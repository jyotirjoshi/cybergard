import type { FastifyInstance } from "fastify";

export type HealthGauge = { name: string; ok: boolean };

type MetricsRouteDeps = {
  collectHealthGauges?: () => Promise<HealthGauge[]>;
  startedAtMs?: number;
};

function sanitizeLabel(input: string): string {
  return input.replace(/[^a-zA-Z0-9_]/g, "_");
}

export async function registerMetricsRoute(app: FastifyInstance, deps: MetricsRouteDeps = {}) {
  const startedAtMs = deps.startedAtMs ?? Date.now();

  app.get("/metrics", async (_req, reply) => {
    const now = Date.now();
    const gauges = deps.collectHealthGauges ? await deps.collectHealthGauges() : [];
    const failedChecks = gauges.filter((gauge) => !gauge.ok).length;
    const lines: string[] = [
      "# HELP cyberguard_process_uptime_seconds Process uptime in seconds.",
      "# TYPE cyberguard_process_uptime_seconds gauge",
      `cyberguard_process_uptime_seconds ${((now - startedAtMs) / 1000).toFixed(3)}`,
      "# HELP cyberguard_process_resident_memory_bytes Resident memory usage in bytes.",
      "# TYPE cyberguard_process_resident_memory_bytes gauge",
      `cyberguard_process_resident_memory_bytes ${process.memoryUsage().rss}`,
      "# HELP cyberguard_health_failed_checks Number of failed startup/runtime health checks.",
      "# TYPE cyberguard_health_failed_checks gauge",
      `cyberguard_health_failed_checks ${failedChecks}`,
    ];

    for (const gauge of gauges) {
      lines.push(
        `cyberguard_health_check{check="${sanitizeLabel(gauge.name)}"} ${gauge.ok ? "1" : "0"}`,
      );
    }

    reply.type("text/plain; version=0.0.4; charset=utf-8");
    return lines.join("\n") + "\n";
  });
}
