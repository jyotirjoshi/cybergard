import { describe, expect, it } from "vitest";
import { makePipelineRunRepo } from "../../../src/infra/db/repositories/pipeline-run.repo";

describe("pipeline run repository", () => {
  it("creates a run with queued status", async () => {
    const repo = makePipelineRunRepo({
      query: async () => ({ rows: [{ id: "run-1", status: "queued" }] }),
    } as any);

    const run = await repo.createPipelineRun({
      tenantId: "tenant-a",
      scopeHash: "scope-a",
      scheduleWindow: "2026-06-18T00:00:00Z",
    });

    expect(run.status).toBe("queued");
  });
});
