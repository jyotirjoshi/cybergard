import type { FastifyInstance } from "fastify";
import { can, type Role } from "../../security/rbac.js";

type RunsRouteDeps = {
  enqueue: (input: { tenantId: string; scopeHash: string; scheduleWindow: string }) => Promise<{ runId: string }>;
  getRun: (runId: string) => Promise<{ id: string; status: string } | null>;
};

export async function registerRunsRoute(app: FastifyInstance, deps: RunsRouteDeps) {
  app.post("/v1/runs", async (req, reply) => {
    const role = (req.headers["x-role"] ?? "auditor") as Role;
    if (!can(role, "runs:create")) {
      return reply.code(403).send({ error: "forbidden" });
    }

    const body = req.body as {
      tenantId: string;
      scopeHash: string;
      scheduleWindow: string;
    };

    const result = await deps.enqueue(body);
    return reply.code(202).send(result);
  });

  app.get("/v1/runs/:runId", async (req, reply) => {
    const role = (req.headers["x-role"] ?? "auditor") as Role;
    if (!can(role, "runs:read")) {
      return reply.code(403).send({ error: "forbidden" });
    }

    const params = req.params as { runId: string };
    const run = await deps.getRun(params.runId);

    if (!run) {
      return reply.code(404).send({ error: "not_found" });
    }

    return run;
  });
}
