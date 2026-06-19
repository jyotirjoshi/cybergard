import { Worker, type Job } from "bullmq";
import { loadEnv } from "../config/env.js";
import { runOrchestratorWithStatus } from "../infra/queue/orchestrator.js";
import { makePgPool } from "../infra/db/client.js";
import { runMigrations } from "../infra/db/migrate.js";
import { makeAssetRepo } from "../infra/db/repositories/asset.repo.js";
import { makeAuditRepo } from "../infra/db/repositories/audit.repo.js";
import { makeComplianceRepo } from "../infra/db/repositories/compliance.repo.js";
import { makeFindingRepo } from "../infra/db/repositories/finding.repo.js";
import { makeIncidentRepo } from "../infra/db/repositories/incident.repo.js";
import { makeLearningRepo } from "../infra/db/repositories/learning.repo.js";
import { makePipelineRunRepo } from "../infra/db/repositories/pipeline-run.repo.js";
import { makeReportRepo } from "../infra/db/repositories/report.repo.js";
import { makeStageOutputRepo } from "../infra/db/repositories/stage-output.repo.js";
import { makeStageRunRepo } from "../infra/db/repositories/stage-run.repo.js";
import { makeQueueConnection, makeQueues, PIPELINE_QUEUE, PIPELINE_RUN_JOB_NAME } from "../infra/queue/queues.js";
import { makeRunPersistence } from "../runtime/persistence.js";
import type { PipelineRunSeed } from "../runtime/stage-handlers.js";
import { renderStartupValidationSummary, runStartupValidation } from "../security/startup-validation.js";
import { makePipelineStageRunner } from "./stage.worker.js";

type PipelineRunJobData = {
  runId?: string;
  tenantId?: string;
  scopeHash?: string;
  scheduleWindow?: string;
  targets?: string[] | string;
  domains?: string[] | string;
  urls?: string[] | string;
  repos?: string[] | string;
  images?: string[] | string;
  existingAssetIds?: string[] | string;
  findings?: unknown[];
  incidents?: unknown[];
  feedbackItems?: unknown[];
};

function toRunSeed(data: PipelineRunJobData): PipelineRunSeed {
  return {
    tenantId: data.tenantId,
    scopeHash: data.scopeHash,
    scheduleWindow: data.scheduleWindow,
    targets: data.targets,
    domains: data.domains,
    urls: data.urls,
    repos: data.repos,
    images: data.images,
    existingAssetIds: data.existingAssetIds,
    findings: data.findings,
    incidents: data.incidents,
    feedbackItems: data.feedbackItems,
  };
}

async function main() {
  const env = loadEnv(process.env);
  const startupValidation = await runStartupValidation(env, { role: "worker" });
  if (startupValidation.checks.length > 0) {
    console.log(renderStartupValidationSummary(startupValidation));
  }

  if (env.migrateOnStart) {
    const migrationPool = makePgPool(env);
    try {
      const migrationResult = await runMigrations(migrationPool as any);
      console.log(
        `orchestrator-worker migrations: applied=${migrationResult.applied.length} skipped=${migrationResult.skipped.length}`,
      );
    } finally {
      await migrationPool.end();
    }
  }

  const queues = makeQueues(env.redisUrl);
  const stageRunner = makePipelineStageRunner(env);
  const pool = makePgPool(env);
  const pipelineRunRepo = makePipelineRunRepo(pool as any);
  const stageRunRepo = makeStageRunRepo(pool as any);
  const persistence = makeRunPersistence({
    assets: makeAssetRepo(pool as any),
    findings: makeFindingRepo(pool as any),
    stageOutputs: makeStageOutputRepo(pool as any),
    incidents: makeIncidentRepo(pool as any),
    reports: makeReportRepo(pool as any),
    compliance: makeComplianceRepo(pool as any),
    learning: makeLearningRepo(pool as any),
    audit: makeAuditRepo(pool as any),
  });

  const worker = new Worker(
    PIPELINE_QUEUE,
    async (job: Job<PipelineRunJobData>) => {
      if (job.name !== PIPELINE_RUN_JOB_NAME) {
        return;
      }

      const runId = job.data.runId ?? job.id;
      if (!runId) {
        throw new Error("pipeline run job is missing runId");
      }

      stageRunner.setRunSeed(runId, toRunSeed(job.data));
      const seed = stageRunner.getRunState(runId)?.seed;
      const tenantId = seed?.tenantId ?? `tenant-${runId}`;
      const scopeHash = seed?.scopeHash ?? "";
      const scheduleWindow = seed?.scheduleWindow || new Date().toISOString();

      await pipelineRunRepo.upsertPipelineRun({
        runId,
        tenantId,
        scopeHash,
        scheduleWindow,
        status: "running",
      });
      await persistence.persistRunStatus(runId, "started", {
        tenantId,
        scopeHash,
        scheduleWindow,
      });

      try {
        const result = await runOrchestratorWithStatus(
          {
            runStage: async (currentRunId, stage) => {
              await stageRunRepo.startStage(currentRunId, stage);

              try {
                const output = await stageRunner.runStageForRun(currentRunId, stage);
                await persistence.persistStageSuccess(currentRunId, stage, output);
                await stageRunRepo.completeStage(currentRunId, stage);
                return output as any;
              } catch (error) {
                await stageRunRepo.failStage(currentRunId, stage, {
                  message: error instanceof Error ? error.message : String(error),
                });
                await persistence.persistStageFailure(currentRunId, stage, error);
                throw error;
              }
            },
          },
          runId,
        );

        const status = result.manualReview
          ? "degraded_manual_review"
          : result.escalatedStages.length > 0 || result.incidentStages.length > 0
            ? "completed_with_events"
            : "completed";

        await pipelineRunRepo.updatePipelineRunStatus(runId, status);
        await persistence.persistRunStatus(runId, status, {
          degraded: result.degraded,
          manualReview: result.manualReview,
          escalatedStages: result.escalatedStages,
          incidentStages: result.incidentStages,
        });
      } catch (error) {
        await pipelineRunRepo.updatePipelineRunStatus(runId, "failed");
        await persistence.persistRunStatus(runId, "failed", {
          message: error instanceof Error ? error.message : String(error),
        });
        throw error;
      } finally {
        stageRunner.clearRun(runId);
      }
    },
    {
      connection: makeQueueConnection(env.redisUrl) as any,
    },
  );

  worker.on("failed", (job, error) => {
    const jobId = job?.id ?? "unknown-job";
    console.error(`pipeline worker failed for ${jobId}`, error);
  });

  worker.on("error", (error) => {
    console.error("pipeline worker error", error);
  });

  await worker.waitUntilReady();
  await queues.pipelineQueue.waitUntilReady();
  console.log("orchestrator-worker ready");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
