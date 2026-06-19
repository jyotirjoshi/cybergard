import { loadEnv } from "../config/env.js";
import { makePgPool } from "../infra/db/client.js";
import { runMigrations } from "../infra/db/migrate.js";
import { makeQueues } from "../infra/queue/queues.js";
import { renderStartupValidationSummary, runStartupValidation } from "../security/startup-validation.js";

type RepeatableQueue = {
  add: (name: string, data: unknown, options?: any) => Promise<unknown>;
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
  const startupValidation = await runStartupValidation(env, { role: "scheduler" });
  if (startupValidation.checks.length > 0) {
    console.log(renderStartupValidationSummary(startupValidation));
  }

  if (env.migrateOnStart) {
    const migrationPool = makePgPool(env);
    try {
      const migrationResult = await runMigrations(migrationPool as any);
      console.log(
        `scheduler migrations: applied=${migrationResult.applied.length} skipped=${migrationResult.skipped.length}`,
      );
    } finally {
      await migrationPool.end();
    }
  }
  const queues = makeQueues(env.redisUrl);
  await registerSchedules(queues.pipelineQueue);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
