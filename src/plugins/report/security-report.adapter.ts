import { request } from "undici";

export type SecurityReportAdapterConfig = {
  endpoint: string;
  authToken?: string;
};

export type SecurityReportInput = {
  runId: string;
  findings: unknown[];
};

export type SecurityReportResult = {
  reportId: string;
  pdfArtifact: string;
  dashboardPayload?: unknown;
};

export function makeSecurityReportAdapter(config: SecurityReportAdapterConfig) {
  return {
    async generateReport(input: SecurityReportInput): Promise<SecurityReportResult> {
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
        body: JSON.stringify(input),
      });

      if (statusCode >= 400) {
        throw new Error(`security report generation failed (${statusCode}): ${await body.text()}`);
      }

      const json = (await body.json()) as {
        reportId?: string;
        pdfArtifact?: string;
        dashboardPayload?: unknown;
      };

      if (!json.reportId || !json.pdfArtifact) {
        throw new Error("security report generation failed: missing reportId/pdfArtifact");
      }

      return {
        reportId: json.reportId,
        pdfArtifact: json.pdfArtifact,
        dashboardPayload: json.dashboardPayload,
      };
    },
  };
}
