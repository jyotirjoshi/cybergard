import { describe, expect, it } from "vitest";
import { loadEnv } from "../../../src/config/env";
import { STAGES } from "../../../src/domain/stages";
import { makeStageRuntime } from "../../../src/runtime/stage-handlers";

function makeTestEnv() {
  return loadEnv({
    NODE_ENV: "test",
    POSTGRES_URL: "postgres://localhost:5432/cyberguard",
    REDIS_URL: "redis://localhost:6379",
  });
}

describe("stage runtime", () => {
  it("executes all stages with in-memory state wiring", async () => {
    const runtime = makeStageRuntime(makeTestEnv());
    const runId = "run-runtime-1";

    runtime.setRunSeed(runId, {
      tenantId: "tenant-a",
      targets: ["10.0.0.10"],
      domains: ["example.com"],
      urls: ["https://app.example.com"],
      repos: ["./repo"],
      images: ["ghcr.io/acme/app:latest"],
    });

    for (const stage of STAGES) {
      const out = await runtime.runStageForRun(runId, stage);
      expect(out).toBeDefined();
    }

    const state = runtime.getRunState(runId);
    expect(state).toBeDefined();
    expect(state?.outputs.learn).toBeDefined();
    expect(state?.outputs.report).toBeDefined();
    runtime.clearRun(runId);
    expect(runtime.getRunState(runId)).toBeUndefined();
  });

  it("uses seeded fallbacks for report, comply, and learn inputs", async () => {
    const runtime = makeStageRuntime(makeTestEnv());
    const runId = "run-runtime-2";

    runtime.setRunSeed(runId, {
      findings: [{ id: "finding-seeded-1" }],
      incidents: [{ id: "incident-seeded-1" }],
      feedbackItems: [{ id: "feedback-seeded-1" }],
    });

    const reportOut = await runtime.runStageForRun(runId, "report");
    expect((reportOut.dashboard_payload as { findingCount: number }).findingCount).toBe(1);

    const complyOut = await runtime.runStageForRun(runId, "comply");
    expect(complyOut.certin_drafts.length).toBeGreaterThan(0);

    const learnOut = await runtime.runStageForRun(runId, "learn");
    expect((learnOut.feedback_stats as { count: number }).count).toBeGreaterThan(0);
  });
});
