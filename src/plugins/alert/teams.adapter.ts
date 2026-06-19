import { request } from "undici";
import type { AlertPayload } from "./slack.adapter.js";

export type TeamsAdapterConfig = {
  webhookUrl: string;
};

export function makeTeamsAdapter(config: TeamsAdapterConfig) {
  return {
    async sendAlert(payload: AlertPayload): Promise<{ channel: "teams"; status: "sent" }> {
      const message = `**[${payload.severity.toUpperCase()}] ${payload.title}**\n\n${payload.body}`;
      const { statusCode, body } = await request(config.webhookUrl, {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          text: message,
        }),
      });

      if (statusCode >= 400) {
        throw new Error(`teams alert failed (${statusCode}): ${await body.text()}`);
      }

      return {
        channel: "teams",
        status: "sent",
      };
    },
  };
}
