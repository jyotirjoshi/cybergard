import { request } from "undici";
import type { AlertPayload } from "./slack.adapter.js";

export type PrometheusAdapterConfig = {
  pushgatewayUrl: string;
  jobName?: string;
};

function severityScore(severity: AlertPayload["severity"]): number {
  if (severity === "critical") return 4;
  if (severity === "high") return 3;
  if (severity === "medium") return 2;
  return 1;
}

export function makePrometheusAdapter(config: PrometheusAdapterConfig) {
  const normalizedBaseUrl = config.pushgatewayUrl.replace(/\/+$/, "");
  const jobName = encodeURIComponent(config.jobName ?? "cyberguard_alerts");

  return {
    async sendAlert(payload: AlertPayload): Promise<{ channel: "prometheus"; status: "sent" }> {
      const metricBody = [
        "# TYPE cyberguard_alert_last_severity gauge",
        `cyberguard_alert_last_severity{severity="${payload.severity}"} ${severityScore(payload.severity)}`,
        "# TYPE cyberguard_alert_total counter",
        `cyberguard_alert_total{severity="${payload.severity}"} 1`,
      ].join("\n");

      const { statusCode, body } = await request(`${normalizedBaseUrl}/metrics/job/${jobName}`, {
        method: "POST",
        headers: {
          "content-type": "text/plain; version=0.0.4; charset=utf-8",
        },
        body: metricBody,
      });

      if (statusCode >= 400) {
        throw new Error(`prometheus push failed (${statusCode}): ${await body.text()}`);
      }

      return {
        channel: "prometheus",
        status: "sent",
      };
    },
  };
}
