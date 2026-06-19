import { request } from "undici";

export type GrafanaAdapterConfig = {
  baseUrl: string;
  apiToken: string;
  dashboardUid?: string;
  tags?: string[];
};

export function makeGrafanaAdapter(config: GrafanaAdapterConfig) {
  const baseUrl = config.baseUrl.replace(/\/+$/, "");

  return {
    async publishDashboard(input: { runId: string; findingCount: number }): Promise<{
      provider: "grafana";
      url: string;
      reference?: string;
    }> {
      const payload = {
        text: `CyberGuard run ${input.runId} completed with ${input.findingCount} findings.`,
        tags: config.tags ?? ["cyberguard", "security"],
        dashboardUID: config.dashboardUid,
        time: Date.now(),
      };

      const { statusCode, body } = await request(`${baseUrl}/api/annotations`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${config.apiToken}`,
          accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (statusCode >= 400) {
        throw new Error(`grafana annotation failed (${statusCode}): ${await body.text()}`);
      }

      const json = (await body.json()) as { id?: number };
      const dashboardPath = config.dashboardUid
        ? `/d/${encodeURIComponent(config.dashboardUid)}`
        : "/dashboards";

      return {
        provider: "grafana",
        reference: json.id ? String(json.id) : undefined,
        url: `${baseUrl}${dashboardPath}`,
      };
    },
  };
}
