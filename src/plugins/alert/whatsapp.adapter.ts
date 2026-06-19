import { request } from "undici";
import type { AlertPayload } from "./slack.adapter.js";

export type WhatsAppAdapterConfig = {
  phoneNumberId: string;
  accessToken: string;
  to: string;
  apiVersion?: string;
};

export function makeWhatsAppAdapter(config: WhatsAppAdapterConfig) {
  const version = config.apiVersion ?? "v20.0";

  return {
    async sendAlert(payload: AlertPayload): Promise<{ channel: "whatsapp"; status: "sent"; id?: string }> {
      const { statusCode, body } = await request(
        `https://graph.facebook.com/${version}/${encodeURIComponent(config.phoneNumberId)}/messages`,
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${config.accessToken}`,
            accept: "application/json",
            "content-type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: config.to,
            type: "text",
            text: {
              body: `[${payload.severity.toUpperCase()}] ${payload.title}\n${payload.body}`,
            },
          }),
        },
      );

      if (statusCode >= 400) {
        throw new Error(`whatsapp alert failed (${statusCode}): ${await body.text()}`);
      }

      const json = (await body.json()) as { messages?: Array<{ id?: string }> };
      return {
        channel: "whatsapp",
        status: "sent",
        id: json.messages?.[0]?.id,
      };
    },
  };
}
