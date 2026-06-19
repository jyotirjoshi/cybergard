import type { FastifyInstance } from "fastify";

type HealthCheck = { name: string; ok: boolean; detail?: string };

type HealthRouteDeps = {
  checkHealth?: () => Promise<HealthCheck[]>;
};

function toStatus(checks: HealthCheck[]): "ok" | "degraded" {
  return checks.some((check) => !check.ok) ? "degraded" : "ok";
}

export async function registerHealthRoute(app: FastifyInstance, deps: HealthRouteDeps = {}) {
  app.get("/health", async (_req, reply) => {
    const checks = deps.checkHealth ? await deps.checkHealth() : [];
    const status = toStatus(checks);

    if (status === "degraded") {
      reply.code(503);
    }

    return {
      status,
      checks,
      timestamp: new Date().toISOString(),
    };
  });

  app.get("/ready", async (_req, reply) => {
    const checks = deps.checkHealth ? await deps.checkHealth() : [];
    const status = toStatus(checks);

    if (status === "degraded") {
      return reply.code(503).send({ status: "not_ready", checks });
    }

    return { status: "ready", checks };
  });
}
