import { Worker, type Job } from "bullmq";
import { loadEnv } from "../config/env.js";
import { runOrchestrator } from "../infra/queue/orchestrator.js";
import { makeQueueConnection, makeQueues, PIPELINE_QUEUE, PIPELINE_RUN_JOB_NAME } from "../infra/queue/queues.js";
import type { PipelineRunSeed } from "../runtime/stage-handlers.js";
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
  const queues = makeQueues(env.redisUrl);
  const stageRunner = makePipelineStageRunner(env);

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

      try {
        await runOrchestrator(
          {
            runStage: (currentRunId, stage) => stageRunner.runStageForRun(currentRunId, stage),
          },
          runId,
        );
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
