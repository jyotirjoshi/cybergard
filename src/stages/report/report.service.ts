type ReportGeneratorAdapter = {
  generateReport: (input: { runId: string; findings: unknown[] }) => Promise<{
    reportId: string;
    pdfArtifact: string;
    dashboardPayload?: unknown;
  }>;
};

type DashboardPublisherAdapter = {
  publishDashboard: (input: { runId: string; findingCount: number }) => Promise<{
    provider: string;
    url?: string;
    reference?: string;
  }>;
};

type ReportServiceDeps = {
  reportGenerator?: ReportGeneratorAdapter;
  dashboardPublisher?: DashboardPublisherAdapter;
  fallbackToStub?: boolean;
};

export function makeReportService(deps: ReportServiceDeps = {}) {
  const fallbackToStub = deps.fallbackToStub ?? true;

  return {
    async runReportStage(input: { runId: string; findings: unknown[] }) {
      const findingCount = input.findings.length;
      const dashboardSync = deps.dashboardPublisher
        ? await deps.dashboardPublisher.publishDashboard({ runId: input.runId, findingCount })
        : null;

      if (deps.reportGenerator) {
        const generated = await deps.reportGenerator.generateReport(input);
        return {
          report_ids: [generated.reportId],
          pdf_artifacts: [generated.pdfArtifact],
          dashboard_payload:
            generated.dashboardPayload
            ?? {
              findingCount,
              dashboard_sync: dashboardSync,
            },
        };
      }

      if (!fallbackToStub) {
        throw new Error("report stage has no configured report generator adapter");
      }

      return {
        report_ids: [`report-${input.runId}`],
        pdf_artifacts: [`artifact://reports/${input.runId}.pdf`],
        dashboard_payload: {
          findingCount,
          dashboard_sync: dashboardSync,
        },
      };
    },
  };
}
