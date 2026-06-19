import { Queue } from "bullmq";

export const PIPELINE_QUEUE = "pipeline-orchestrator";
export const STAGE_QUEUE = "pipeline-stage";
export const DLQ_QUEUE = "pipeline-dlq";
export const PIPELINE_RUN_JOB_NAME = "pipeline.run";

export type PipelineQueue = Pick<Queue, "add">;

export function makeQueueConnection(redisUrl: string): Record<string, unknown> {
  const parsed = new URL(redisUrl);
  const connection: Record<string, unknown> = {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 6379,
    db: parsed.pathname && parsed.pathname !== "/" ? Number(parsed.pathname.slice(1)) : 0,
  };

  if (parsed.username) {
    connection.username = decodeURIComponent(parsed.username);
  }

  if (parsed.password) {
    connection.password = decodeURIComponent(parsed.password);
  }

  if (parsed.protocol === "rediss:") {
    connection.tls = {};
  }

  return connection;
}

export function makeQueues(redisUrl: string) {
  const connection = makeQueueConnection(redisUrl);
  return {
    pipelineQueue: new Queue(PIPELINE_QUEUE, { connection: connection as any }),
    stageQueue: new Queue(STAGE_QUEUE, { connection: connection as any }),
    dlqQueue: new Queue(DLQ_QUEUE, { connection: connection as any }),
  };
}
