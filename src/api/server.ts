import Fastify, { type FastifyInstance } from "fastify";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv, type AppEnv } from "../config/env.js";
import { renderStartupValidationSummary, runStartupValidation } from "../security/startup-validation.js";
import { makePgPool } from "../infra/db/client.js";
import { runMigrations } from "../infra/db/migrate.js";
import { makePipelineRunRepo } from "../infra/db/repositories/pipeline-run.repo.js";
import { enqueuePipelineRun } from "../infra/queue/orchestrator.js";
import { registerHealthRoute } from "./routes/health.route.js";
import { registerMetricsRoute } from "./routes/metrics.route.js";
import { registerRunsRoute } from "./routes/runs.route.js";
import { registerWebhooksRoute } from "./routes/webhooks.route.js";

export type ApiDeps = {
  enqueue: (input: { tenantId: string; scopeHash: string; scheduleWindow: string }) => Promise<{ runId: string }>;
  getRun: (runId: string) => Promise<{ id: string; status: string } | null>;
};

type BuildServerOptions = {
  enableMetricsEndpoint?: boolean;
  startupChecks?: Array<{ name: string; ok: boolean; detail?: string }>;
};

export async function buildServer(deps: ApiDeps, options: BuildServerOptions = {}): Promise<FastifyInstance> {
  const app = Fastify();
  const startupChecks = options.startupChecks ?? [];

  await registerHealthRoute(app, {
    checkHealth: async () => startupChecks,
  });
  if (options.enableMetricsEndpoint) {
    await registerMetricsRoute(app, {
      collectHealthGauges: async () => startupChecks.map((check) => ({ name: check.name, ok: check.ok })),
    });
  }
  await registerRunsRoute(app, deps);
  await registerWebhooksRoute(app);

  return app;
}

type EnqueueFn = (input: { tenantId: string; scopeHash: string; scheduleWindow: string }) => Promise<{ runId: string }>;

type PipelineRunRepoLike = {
  upsertPipelineRun: (input: {
    runId: string;
    tenantId: string;
    scopeHash: string;
    scheduleWindow: string;
    status: string;
  }) => Promise<{ id: string; status: string } | undefined>;
  getPipelineRun: (runId: string) => Promise<{ id: string; status: string } | null>;
};

export function makeApiDeps(repo: PipelineRunRepoLike, enqueueFn: EnqueueFn = enqueuePipelineRun): ApiDeps {
  return {
    enqueue: async (input) => {
      const queued = await enqueueFn(input);

      await repo.upsertPipelineRun({
        runId: queued.runId,
        tenantId: input.tenantId,
        scopeHash: input.scopeHash,
        scheduleWindow: input.scheduleWindow,
        status: "queued",
      });

      return queued;
    },

    getRun: (runId) => repo.getPipelineRun(runId),
  };
}

export function makeRuntimeApiDeps(env: AppEnv): ApiDeps {
  const pool = makePgPool(env);
  const repo = makePipelineRunRepo(pool as any);
  return makeApiDeps(repo);
}

async function main() {
  const env = loadEnv(process.env);
  const startupValidation = await runStartupValidation(env, { role: "api" });
  if (startupValidation.checks.length > 0) {
    console.log(renderStartupValidationSummary(startupValidation));
  }

  if (env.migrateOnStart) {
    const migrationPool = makePgPool(env);
    try {
      const migrationResult = await runMigrations(migrationPool as any);
      console.log(
        `api-server migrations: applied=${migrationResult.applied.length} skipped=${migrationResult.skipped.length}`,
      );
    } finally {
      await migrationPool.end();
    }
  }

  const app = await buildServer(makeRuntimeApiDeps(env), {
    enableMetricsEndpoint: env.enableMetricsEndpoint,
    startupChecks: startupValidation.checks.map((check) => ({
      name: `${check.kind}:${check.name}`,
      ok: check.severity !== "error",
      detail: check.detail,
    })),
  });
  const host = process.env.API_HOST ?? "0.0.0.0";
  const port = Number(process.env.API_PORT ?? 3000);
  await app.listen({ host, port });
  console.log(`api-server listening on ${host}:${port}`);
}

const isDirectRun =
  typeof process.argv[1] === "string" && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
