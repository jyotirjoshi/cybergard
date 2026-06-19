import { Queue } from "bullmq";
import Redis from "ioredis";

export const PIPELINE_QUEUE = "pipeline-orchestrator";
export const STAGE_QUEUE = "pipeline-stage";
export const DLQ_QUEUE = "pipeline-dlq";
export const PIPELINE_RUN_JOB_NAME = "pipeline.run";

export type PipelineQueue = Pick<Queue, "add">;

export function makeQueues(redisUrl: string) {
  const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });
  return {
    pipelineQueue: new Queue(PIPELINE_QUEUE, { connection }),
    stageQueue: new Queue(STAGE_QUEUE, { connection }),
    dlqQueue: new Queue(DLQ_QUEUE, { connection }),
  };
}
