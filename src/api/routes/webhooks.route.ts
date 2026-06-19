import type { FastifyInstance } from "fastify";
import { can, type Role } from "../../security/rbac.js";

export async function registerWebhooksRoute(app: FastifyInstance) {
  app.post("/webhooks/wazuh", async (req, reply) => {
    const role = (req.headers["x-role"] ?? "auditor") as Role;
    if (!can(role, "webhooks:ingest")) {
      return reply.code(403).send({ error: "forbidden" });
    }

    return reply.code(202).send({ accepted: true, event: req.body });
  });
}
