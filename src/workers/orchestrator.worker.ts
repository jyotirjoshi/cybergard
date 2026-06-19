import { loadEnv } from "../config/env.js";
import { makeQueues } from "../infra/queue/queues.js";

async function main() {
  const env = loadEnv(process.env);
  const queues = makeQueues(env.redisUrl);
  await queues.pipelineQueue.waitUntilReady();
  console.log("orchestrator-worker ready");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
