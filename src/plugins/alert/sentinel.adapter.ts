import { request } from "undici";
import type { AlertPayload } from "./slack.adapter.js";

export type SentinelAdapterConfig = {
  endpoint: string;
  authToken: string;
};

export function makeSentinelAdapter(config: SentinelAdapterConfig) {
  return {
    async sendAlert(payload: AlertPayload): Promise<{ channel: "sentinel"; status: "sent" }> {
      const { statusCode, body } = await request(config.endpoint, {
        method: "POST",
        headers: {
          authorization: `Bearer ${config.authToken}`,
          accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          kind: "cyberguard_alert",
          severity: payload.severity,
          title: payload.title,
          description: payload.body,
          tags: payload.tags ?? [],
          occurredAt: new Date().toISOString(),
        }),
      });

      if (statusCode >= 400) {
        throw new Error(`sentinel alert failed (${statusCode}): ${await body.text()}`);
      }

      return {
        channel: "sentinel",
        status: "sent",
      };
    },
  };
}
