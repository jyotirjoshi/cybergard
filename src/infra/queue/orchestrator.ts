import type { StageOutputMap } from "../../domain/contracts.js";
import type { StageName } from "../../domain/stages.js";
import { createHash } from "node:crypto";
import {
  buildRunIdempotencyKey,
  makeIdempotencyLock,
  type PipelineRunIdentity,
  type PipelineRunIdempotencyLock,
} from "./idempotency-lock.js";
import { makeQueues, PIPELINE_RUN_JOB_NAME, type PipelineQueue } from "./queues.js";

const ORDER: StageName[] = [
  "discover",
  "recon",
  "scan",
  "enrich",
  "prioritize",
  "ticket",
  "alert",
  "respond",
  "report",
  "comply",
  "learn",
];

export function getNextStage(stage: StageName): StageName | null {
  const index = ORDER.indexOf(stage);
  return index === -1 || index === ORDER.length - 1 ? null : ORDER[index + 1];
}

export type EnqueueInput = {
  tenantId: string;
  scopeHash: string;
  scheduleWindow: string;
};

export type EnqueueDependencies = {
  pipelineQueue: PipelineQueue;
  idempotencyLock: PipelineRunIdempotencyLock;
  lockTtlMs?: number;
};

type DegradedStage = "discover" | "recon" | "scan";
type EscalationStage = "ticket" | "alert";
type IncidentStage = "respond";
type EscalationEvent = { runId: string; stage: EscalationStage; error: unknown };
type IncidentEvent = { runId: string; stage: IncidentStage; error: unknown };

export type OrchestratorContext = {
  runStage: <S extends StageName>(runId: string, stage: S) => Promise<StageOutputMap[S]>;
  onDegraded?: (event: { runId: string; stage: DegradedStage; error: unknown }) => Promise<void> | void;
  onEscalation?: (event: { runId: string; stage: EscalationStage; error: unknown }) => Promise<void> | void;
  onIncident?: (event: { runId: string; stage: IncidentStage; error: unknown }) => Promise<void> | void;
};

export type OrchestratorRunStatus = {
  degraded: boolean;
  manualReview: boolean;
  escalatedStages: EscalationStage[];
  escalationEvents: EscalationEvent[];
  incidentStages: IncidentStage[];
  incidentEvents: IncidentEvent[];
};

const DEGRADE_STAGES = new Set<StageName>(["discover", "recon", "scan"]);
const ESCALATION_RETRY_STAGES = new Set<StageName>(["ticket", "alert"]);
let cachedDefaultEnqueueDependencies: EnqueueDependencies | null = null;

function makeDeterministicRunId(identity: PipelineRunIdentity): string {
  const idempotencyKey = buildRunIdempotencyKey(identity);
  const digest = createHash("sha256").update(idempotencyKey).digest("hex");
  return `run_${digest.slice(0, 24)}`;
}

function getDefaultEnqueueDependencies(): EnqueueDependencies {
  if (cachedDefaultEnqueueDependencies) {
    return cachedDefaultEnqueueDependencies;
  }

  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    throw new Error("REDIS_URL is required to enqueue pipeline runs without explicit dependencies");
  }

  const { pipelineQueue } = makeQueues(redisUrl);
  const idempotencyLock = makeIdempotencyLock(redisUrl);
  cachedDefaultEnqueueDependencies = { pipelineQueue, idempotencyLock };
  return cachedDefaultEnqueueDependencies;
}

export async function enqueuePipelineRun(input: EnqueueInput): Promise<{ runId: string }> {
  return enqueuePipelineRunWithDeps(input, getDefaultEnqueueDependencies());
}

export async function enqueuePipelineRunWithDeps(
  input: EnqueueInput,
  deps: EnqueueDependencies,
): Promise<{ runId: string }> {
  const runId = makeDeterministicRunId(input);
  const idempotencyKey = buildRunIdempotencyKey(input);
  const ttlMs = deps.lockTtlMs ?? 30_000;
  const acquired = await deps.idempotencyLock.acquire(idempotencyKey, ttlMs);

  if (!acquired) {
    return { runId };
  }

  try {
    await deps.pipelineQueue.add(PIPELINE_RUN_JOB_NAME, { ...input, runId }, { jobId: runId });
  } catch (error) {
    await deps.idempotencyLock.release(idempotencyKey);
    throw error;
  }

  return { runId };
}

export async function runOrchestrator(ctx: OrchestratorContext, runId: string): Promise<void> {
  await runOrchestratorWithStatus(ctx, runId);
}

export async function runOrchestratorWithStatus(
  ctx: OrchestratorContext,
  runId: string,
): Promise<OrchestratorRunStatus> {
  const status: OrchestratorRunStatus = {
    degraded: false,
    manualReview: false,
    escalatedStages: [],
    escalationEvents: [],
    incidentStages: [],
    incidentEvents: [],
  };

  for (const stage of ORDER) {
    if (DEGRADE_STAGES.has(stage)) {
      try {
        await ctx.runStage(runId, stage);
      } catch (error) {
        status.degraded = true;
        status.manualReview = true;
        await ctx.onDegraded?.({ runId, stage: stage as DegradedStage, error });
      }
      continue;
    }

    if (ESCALATION_RETRY_STAGES.has(stage)) {
      try {
        await ctx.runStage(runId, stage);
      } catch (error) {
        const escalationEvent: EscalationEvent = { runId, stage: stage as EscalationStage, error };
        status.escalatedStages.push(escalationEvent.stage);
        status.escalationEvents.push(escalationEvent);
        try {
          await ctx.onEscalation?.(escalationEvent);
        } catch {
          // Hook failures must not block retry of escalated stages.
        }
        try {
          await ctx.runStage(runId, stage);
        } catch {
          // Escalated stage remains recorded; execution proceeds by policy.
        }
      }
      continue;
    }

    if (stage === "respond") {
      try {
        await ctx.runStage(runId, stage);
      } catch (error) {
        const incidentEvent: IncidentEvent = { runId, stage, error };
        status.incidentStages.push(stage);
        status.incidentEvents.push(incidentEvent);
        await ctx.onIncident?.(incidentEvent);
      }
      continue;
    }

    await ctx.runStage(runId, stage);
  }

  return status;
}

export function shouldRetryStage(stage: StageName, attempt: number): boolean {
  const maxAttempts = stage === "ticket" || stage === "alert" ? 5 : 3;
  return attempt < maxAttempts;
}

export function classifyFailure(stage: StageName): string {
  if (stage === "discover" || stage === "recon" || stage === "scan") {
    return "degraded_manual_review";
  }

  if (stage === "ticket" || stage === "alert") {
    return "escalate_and_retry";
  }

  if (stage === "respond") {
    return "incident_mandatory";
  }

  return "stage_failed";
}
