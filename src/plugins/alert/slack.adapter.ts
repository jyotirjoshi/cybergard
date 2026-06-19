import { request } from "undici";

export type AlertSeverity = "critical" | "high" | "medium" | "low";

export type AlertPayload = {
  title: string;
  body: string;
  severity: AlertSeverity;
  tags?: string[];
};

export type SlackAdapterConfig = {
  webhookUrl?: string;
  botToken?: string;
  channel?: string;
  apiBaseUrl?: string;
};

export function makeSlackAdapter(config: SlackAdapterConfig) {
  const apiBaseUrl = (config.apiBaseUrl ?? "https://slack.com/api").replace(/\/+$/, "");

  return {
    async sendAlert(payload: AlertPayload): Promise<{ channel: "slack"; status: "sent"; id?: string }> {
      const message = `[${payload.severity.toUpperCase()}] ${payload.title}\n${payload.body}`;

      if (config.webhookUrl) {
        const { statusCode, body } = await request(config.webhookUrl, {
          method: "POST",
          headers: {
            "content-type": "application/json",
          },
          body: JSON.stringify({ text: message }),
        });

        if (statusCode >= 400) {
          throw new Error(`slack webhook alert failed (${statusCode}): ${await body.text()}`);
        }

        return { channel: "slack", status: "sent" };
      }

      if (config.botToken && config.channel) {
        const { statusCode, body } = await request(`${apiBaseUrl}/chat.postMessage`, {
          method: "POST",
          headers: {
            authorization: `Bearer ${config.botToken}`,
            accept: "application/json",
            "content-type": "application/json",
          },
          body: JSON.stringify({
            channel: config.channel,
            text: message,
          }),
        });

        const json = (await body.json()) as { ok?: boolean; ts?: string; error?: string };
        if (statusCode >= 400 || !json.ok) {
          throw new Error(`slack bot alert failed (${statusCode}): ${json.error ?? "unknown_error"}`);
        }

        return { channel: "slack", status: "sent", id: json.ts };
      }

      throw new Error("slack adapter is not configured (webhookUrl or botToken+channel required)");
    },
  };
}
