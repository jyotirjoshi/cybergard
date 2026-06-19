import { describe, expect, it } from "vitest";
import { buildServer } from "../../../src/api/server.js";

describe("health and metrics routes", () => {
  it("reports degraded health when startup checks fail", async () => {
    const app = await buildServer(
      {
        enqueue: async () => ({ runId: "run-1" }),
        getRun: async () => ({ id: "run-1", status: "queued" }),
      } as any,
      {
        startupChecks: [
          { name: "db", ok: true },
          { name: "redis", ok: false, detail: "connection refused" },
        ],
      },
    );

    const health = await app.inject({ method: "GET", url: "/health" });
    expect(health.statusCode).toBe(503);
    expect(health.json().status).toBe("degraded");

    const ready = await app.inject({ method: "GET", url: "/ready" });
    expect(ready.statusCode).toBe(503);
    expect(ready.json().status).toBe("not_ready");
  });

  it("exposes prometheus metrics when enabled", async () => {
    const app = await buildServer(
      {
        enqueue: async () => ({ runId: "run-1" }),
        getRun: async () => ({ id: "run-1", status: "queued" }),
      } as any,
      {
        enableMetricsEndpoint: true,
        startupChecks: [{ name: "db", ok: true }],
      },
    );

    const metrics = await app.inject({ method: "GET", url: "/metrics" });
    expect(metrics.statusCode).toBe(200);
    expect(metrics.body).toContain("cyberguard_process_uptime_seconds");
    expect(metrics.body).toContain('cyberguard_health_check{check="db"} 1');
  });
});
