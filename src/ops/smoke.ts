import { loadEnv } from "../config/env.js";
import { STAGES } from "../domain/stages.js";
import { runOrchestratorWithStatus } from "../infra/queue/orchestrator.js";
import { makeStageRuntime, type PipelineRunSeed } from "../runtime/stage-handlers.js";
import { renderStartupValidationSummary, runStartupValidation } from "../security/startup-validation.js";

type SmokeMode = "staging" | "prod";

type SmokeOptions = {
  mode: SmokeMode;
  strict: boolean;
  requireLiveAdapters: boolean;
};

function parseCsv(value: string | undefined, fallback: string[]): string[] {
  if (!value || !value.trim()) {
    return fallback;
  }

  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseOptions(argv: string[]): SmokeOptions {
  const modeArg = argv.find((arg) => arg.startsWith("--mode="));
  const mode = (modeArg?.split("=")[1] ?? "staging") as SmokeMode;
  const strict = argv.includes("--strict") || mode === "prod";
  const requireLiveAdapters = argv.includes("--require-live-adapters") || mode === "prod";

  if (mode !== "staging" && mode !== "prod") {
    throw new Error(`unsupported mode '${mode}'. Use --mode=staging or --mode=prod.`);
  }

  return { mode, strict, requireLiveAdapters };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function summarizeStageOutput(output: unknown): Record<string, number> {
  const record = asRecord(output);
  if (!record) {
    return {};
  }

  const counts: Record<string, number> = {};
  for (const [key, value] of Object.entries(record)) {
    if (Array.isArray(value)) {
      counts[key] = value.length;
    }
  }
  return counts;
}

function buildSeedFromEnv(): PipelineRunSeed {
  return {
    tenantId: process.env.SMOKE_TENANT_ID ?? "smoke-tenant",
    scopeHash: process.env.SMOKE_SCOPE_HASH ?? "smoke-scope",
    scheduleWindow: process.env.SMOKE_SCHEDULE_WINDOW ?? new Date().toISOString(),
    targets: parseCsv(process.env.SMOKE_TARGETS, ["127.0.0.1"]),
    domains: parseCsv(process.env.SMOKE_DOMAINS, ["example.com"]),
    urls: parseCsv(process.env.SMOKE_URLS, ["https://example.com"]),
    repos: parseCsv(process.env.SMOKE_REPOS, ["."]),
    images: parseCsv(process.env.SMOKE_IMAGES, ["alpine:latest"]),
  };
}

async function main() {
  const options = parseOptions(process.argv.slice(2));
  const env = loadEnv(process.env);

  const startupValidation = await runStartupValidation(env, {
    role: "smoke",
    includeBinaryChecks: true,
    includeEndpointChecks: true,
    requireLiveAdapterCoverage: options.requireLiveAdapters,
    failOnError: options.strict,
  });
  console.log(renderStartupValidationSummary(startupValidation));

  const runtime = makeStageRuntime(env);
  const runId = `smoke-${options.mode}-${Date.now()}`;
  runtime.setRunSeed(runId, buildSeedFromEnv());

  const stageOrder: string[] = [];
  const orchestratorStatus = await runOrchestratorWithStatus(
    {
      runStage: async (currentRunId, stage) => {
        stageOrder.push(stage);
        return runtime.runStageForRun(currentRunId, stage);
      },
    },
    runId,
  );

  const state = runtime.getRunState(runId);
  const summary = {
    mode: options.mode,
    runId,
    strict: options.strict,
    startup: {
      checks: startupValidation.checks.length,
      warnings: startupValidation.warnings.length,
      errors: startupValidation.errors.length,
    },
    orchestrator: orchestratorStatus,
    stage_order: stageOrder,
    stage_outputs: STAGES.map((stage) => ({
      stage,
      produced: state?.outputs[stage] !== undefined,
      counts: summarizeStageOutput(state?.outputs[stage]),
    })),
  };

  console.log(JSON.stringify(summary, null, 2));

  const stageOrderValid = stageOrder.length === STAGES.length;
  const hasPipelineIssues =
    orchestratorStatus.degraded ||
    orchestratorStatus.manualReview ||
    orchestratorStatus.escalatedStages.length > 0 ||
    orchestratorStatus.incidentStages.length > 0;

  if (options.strict && (!stageOrderValid || hasPipelineIssues || startupValidation.errors.length > 0)) {
    throw new Error("strict smoke run failed. Review startup and orchestrator summary output.");
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
