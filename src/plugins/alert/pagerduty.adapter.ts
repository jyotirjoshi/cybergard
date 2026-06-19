import { request } from "undici";
import type { AlertPayload } from "./slack.adapter.js";

export type PagerDutyAdapterConfig = {
  routingKey: string;
  source?: string;
  component?: string;
  group?: string;
  class?: string;
  apiBaseUrl?: string;
};

function mapSeverity(severity: AlertPayload["severity"]): "critical" | "error" | "warning" | "info" {
  if (severity === "critical") return "critical";
  if (severity === "high") return "error";
  if (severity === "medium") return "warning";
  return "info";
}

export function makePagerDutyAdapter(config: PagerDutyAdapterConfig) {
  const apiBaseUrl = (config.apiBaseUrl ?? "https://events.pagerduty.com").replace(/\/+$/, "");

  return {
    async sendAlert(payload: AlertPayload): Promise<{ channel: "pagerduty"; status: "sent"; dedupKey?: string }> {
      const { statusCode, body } = await request(`${apiBaseUrl}/v2/enqueue`, {
        method: "POST",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          routing_key: config.routingKey,
          event_action: "trigger",
          payload: {
            summary: payload.title,
            source: config.source ?? "cyberguard",
            severity: mapSeverity(payload.severity),
            component: config.component,
            group: config.group,
            class: config.class,
            custom_details: {
              body: payload.body,
              tags: payload.tags ?? [],
            },
          },
        }),
      });

      const json = (await body.json()) as { status?: string; dedup_key?: string; message?: string };
      if (statusCode >= 400 || json.status !== "success") {
        throw new Error(`pagerduty alert failed (${statusCode}): ${json.message ?? "unknown_error"}`);
      }

      return {
        channel: "pagerduty",
        status: "sent",
        dedupKey: json.dedup_key,
      };
    },
  };
}
