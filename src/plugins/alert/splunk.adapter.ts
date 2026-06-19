import { request } from "undici";
import type { AlertPayload } from "./slack.adapter.js";

export type SplunkAdapterConfig = {
  hecUrl: string;
  token: string;
  index?: string;
  source?: string;
  sourcetype?: string;
};

export function makeSplunkAdapter(config: SplunkAdapterConfig) {
  return {
    async sendAlert(payload: AlertPayload): Promise<{ channel: "splunk"; status: "sent" }> {
      const bodyPayload = {
        event: {
          title: payload.title,
          body: payload.body,
          severity: payload.severity,
          tags: payload.tags ?? [],
        },
        source: config.source ?? "cyberguard",
        sourcetype: config.sourcetype ?? "cyberguard:alert",
        index: config.index,
      };

      const { statusCode, body } = await request(config.hecUrl, {
        method: "POST",
        headers: {
          authorization: `Splunk ${config.token}`,
          accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify(bodyPayload),
      });

      if (statusCode >= 400) {
        throw new Error(`splunk alert failed (${statusCode}): ${await body.text()}`);
      }

      return {
        channel: "splunk",
        status: "sent",
      };
    },
  };
}
