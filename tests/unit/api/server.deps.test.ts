import { describe, expect, it } from "vitest";
import { makeApiDeps } from "../../../src/api/server";

describe("api deps wiring", () => {
  it("enqueues run and upserts queued status for immediate read consistency", async () => {
    const upsertCalls: Array<Record<string, unknown>> = [];
    const repo = {
      upsertPipelineRun: async (input: Record<string, unknown>) => {
        upsertCalls.push(input);
        return { id: String(input.runId), status: "queued" };
      },
      getPipelineRun: async () => null,
    };

    const deps = makeApiDeps(repo as any, async () => ({ runId: "run-123" }));
    const result = await deps.enqueue({
      tenantId: "tenant-a",
      scopeHash: "scope-a",
      scheduleWindow: "2026-06-19T00:00:00Z",
    });

    expect(result).toEqual({ runId: "run-123" });
    expect(upsertCalls).toEqual([
      {
        runId: "run-123",
        tenantId: "tenant-a",
        scopeHash: "scope-a",
        scheduleWindow: "2026-06-19T00:00:00Z",
        status: "queued",
      },
    ]);
  });

  it("reads run state from repository", async () => {
    const repo = {
      upsertPipelineRun: async () => ({ id: "run-1", status: "queued" }),
      getPipelineRun: async (runId: string) => ({ id: runId, status: "completed" }),
    };

    const deps = makeApiDeps(repo as any, async () => ({ runId: "run-1" }));
    const run = await deps.getRun("run-1");

    expect(run).toEqual({ id: "run-1", status: "completed" });
  });
});
