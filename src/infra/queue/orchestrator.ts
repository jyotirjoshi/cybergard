import type { StageOutputMap } from "../../domain/contracts.js";
import type { StageName } from "../../domain/stages.js";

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

export type OrchestratorContext = {
  runStage: <S extends StageName>(runId: string, stage: S) => Promise<StageOutputMap[S]>;
};

export async function enqueuePipelineRun(input: EnqueueInput): Promise<{ runId: string }> {
  const runId = `run_${crypto.randomUUID()}`;
  void input;
  return { runId };
}

export async function runOrchestrator(ctx: OrchestratorContext, runId: string): Promise<void> {
  for (const stage of ORDER) {
    await ctx.runStage(runId, stage);
  }
}
