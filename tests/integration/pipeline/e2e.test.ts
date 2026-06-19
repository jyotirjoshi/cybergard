import { describe, expect, it } from "vitest";
import { runOrchestrator } from "../../../src/infra/queue/orchestrator";

describe("11-stage pipeline e2e", () => {
  it("executes all stages in order", async () => {
    const seen: string[] = [];

    await runOrchestrator(
      {
        runStage: async (_runId, stage) => {
          seen.push(stage);
          return {} as any;
        },
      },
      "run-1",
    );

    expect(seen).toEqual([
      "discover",
      "recon",
      "scan",
      "enrich",
      "prioritize",
      "ticket",
      "alert",
      "respond",
      "report",
      "comply",
      "learn",
    ]);
  });
});
