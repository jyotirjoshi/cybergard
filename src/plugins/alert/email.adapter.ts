import { request } from "undici";
import type { AlertPayload } from "./slack.adapter.js";

export type EmailAdapterConfig = {
  endpoint: string;
  to: string[];
  from?: string;
  authToken?: string;
};

export function makeEmailAdapter(config: EmailAdapterConfig) {
  return {
    async sendAlert(payload: AlertPayload): Promise<{ channel: "email"; status: "sent"; id?: string }> {
      const headers: Record<string, string> = {
        accept: "application/json",
        "content-type": "application/json",
      };

      if (config.authToken) {
        headers.authorization = `Bearer ${config.authToken}`;
      }

      const { statusCode, body } = await request(config.endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          to: config.to,
          from: config.from,
          subject: `[${payload.severity.toUpperCase()}] ${payload.title}`,
          text: payload.body,
          tags: payload.tags ?? [],
        }),
      });

      if (statusCode >= 400) {
        throw new Error(`email alert failed (${statusCode}): ${await body.text()}`);
      }

      const json = (await body.json()) as { id?: string };
      return {
        channel: "email",
        status: "sent",
        id: json.id,
      };
    },
  };
}
