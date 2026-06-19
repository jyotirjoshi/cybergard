import { describe, expect, it } from "vitest";
import { makeReportService } from "../../../src/stages/report/report.service";

describe("report service", () => {
  it("uses report generator adapter when configured", async () => {
    const service = makeReportService({
      reportGenerator: {
        generateReport: async () => ({
          reportId: "report-42",
          pdfArtifact: "artifact://reports/report-42.pdf",
          dashboardPayload: { findingCount: 7 },
        }),
      },
    });

    const out = await service.runReportStage({
      runId: "run-42",
      findings: [{ id: "f1" }],
    });

    expect(out.report_ids).toEqual(["report-42"]);
    expect(out.pdf_artifacts).toEqual(["artifact://reports/report-42.pdf"]);
    expect(out.dashboard_payload).toEqual({ findingCount: 7 });
  });

  it("publishes dashboard payload via grafana-compatible adapter", async () => {
    const service = makeReportService({
      dashboardPublisher: {
        publishDashboard: async () => ({
          provider: "grafana",
          url: "https://grafana.example.com/d/security-overview",
          reference: "ann-44",
        }),
      },
    });

    const out = await service.runReportStage({
      runId: "run-99",
      findings: [{ id: "f-1" }, { id: "f-2" }],
    });

    expect(out.dashboard_payload).toEqual({
      findingCount: 2,
      dashboard_sync: {
        provider: "grafana",
        url: "https://grafana.example.com/d/security-overview",
        reference: "ann-44",
      },
    });
  });
});
