import Fastify, { type FastifyInstance } from "fastify";
import { registerHealthRoute } from "./routes/health.route.js";
import { registerRunsRoute } from "./routes/runs.route.js";
import { registerWebhooksRoute } from "./routes/webhooks.route.js";

export type ApiDeps = {
  enqueue: (input: { tenantId: string; scopeHash: string; scheduleWindow: string }) => Promise<{ runId: string }>;
  getRun: (runId: string) => Promise<{ id: string; status: string } | null>;
};

export async function buildServer(deps: ApiDeps): Promise<FastifyInstance> {
  const app = Fastify();

  await registerHealthRoute(app);
  await registerRunsRoute(app, deps);
  await registerWebhooksRoute(app);

  return app;
}
