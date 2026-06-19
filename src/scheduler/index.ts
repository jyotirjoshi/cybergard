import { loadEnv } from "../config/env.js";
import { makeQueues } from "../infra/queue/queues.js";

type RepeatableQueue = {
  add: (name: string, data: unknown, options?: unknown) => Promise<unknown>;
};

export async function registerSchedules(queue: RepeatableQueue): Promise<void> {
  await queue.add(
    "daily-discovery",
    { trigger: "schedule", profile: "daily-discovery" },
    { repeat: { pattern: "0 0 * * *" } },
  );

  await queue.add(
    "hourly-recon",
    { trigger: "schedule", profile: "hourly-recon" },
    { repeat: { pattern: "0 * * * *" } },
  );
}

async function main() {
  const env = loadEnv(process.env);
  const queues = makeQueues(env.redisUrl);
  await registerSchedules(queues.pipelineQueue);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
