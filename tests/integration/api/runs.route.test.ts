import { describe, expect, it } from "vitest";
import { buildServer } from "../../../src/api/server";

describe("runs route", () => {
  it("creates a run", async () => {
    const app = await buildServer({
      enqueue: async () => ({ runId: "run-1" }),
      getRun: async () => ({ id: "run-1", status: "queued" }),
    } as any);

    const res = await app.inject({
      method: "POST",
      url: "/v1/runs",
      payload: { tenantId: "tenant-a", scopeHash: "scope-a", scheduleWindow: "2026-06-18T00:00:00Z" },
      headers: { "x-role": "admin" },
    });

    expect(res.statusCode).toBe(202);
    expect(res.json().runId).toBe("run-1");
  });
});
