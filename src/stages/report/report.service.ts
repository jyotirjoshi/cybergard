type ReportGeneratorAdapter = {
  generateReport: (input: { runId: string; findings: unknown[] }) => Promise<{
    reportId: string;
    pdfArtifact: string;
    dashboardPayload?: unknown;
  }>;
};

type ReportServiceDeps = {
  reportGenerator?: ReportGeneratorAdapter;
  fallbackToStub?: boolean;
};

export function makeReportService(deps: ReportServiceDeps = {}) {
  const fallbackToStub = deps.fallbackToStub ?? true;

  return {
    async runReportStage(input: { runId: string; findings: unknown[] }) {
      if (deps.reportGenerator) {
        const generated = await deps.reportGenerator.generateReport(input);
        return {
          report_ids: [generated.reportId],
          pdf_artifacts: [generated.pdfArtifact],
          dashboard_payload: generated.dashboardPayload ?? { findingCount: input.findings.length },
        };
      }

      if (!fallbackToStub) {
        throw new Error("report stage has no configured report generator adapter");
      }

      return {
        report_ids: [`report-${input.runId}`],
        pdf_artifacts: [`artifact://reports/${input.runId}.pdf`],
        dashboard_payload: { findingCount: input.findings.length },
      };
    },
  };
}
