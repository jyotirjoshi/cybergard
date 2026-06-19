export function makeReportService() {
  return {
    async runReportStage(input: { runId: string; findings: any[] }) {
      return {
        report_ids: [`report-${input.runId}`],
        pdf_artifacts: [`artifact://reports/${input.runId}.pdf`],
        dashboard_payload: { findingCount: input.findings.length },
      };
    },
  };
}
