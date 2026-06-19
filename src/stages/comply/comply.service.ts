type CertInAdapter = {
  createIncidentDraft: (incident: unknown, index: number) => Promise<{ id: string; reference?: string }>;
};

type ControlGapAnalyzer = {
  analyze: (input: { incidents: unknown[] }) => Promise<{
    controlGaps: unknown[];
    deadlineAlerts: unknown[];
  }>;
};

type ComplyServiceDeps = {
  certin?: CertInAdapter;
  controlGapAnalyzer?: ControlGapAnalyzer;
};

export function makeComplyService(deps: ComplyServiceDeps = {}) {
  return {
    async runComplyStage(input: { incidents: unknown[] }) {
      const certinDrafts: Array<{ id: string; incident: unknown; reference?: string }> = [];

      for (const [index, incident] of input.incidents.entries()) {
        if (deps.certin) {
          const draft = await deps.certin.createIncidentDraft(incident, index);
          certinDrafts.push({ id: draft.id, incident, reference: draft.reference });
          continue;
        }

        certinDrafts.push({
          id: `certin-${index + 1}`,
          incident,
        });
      }

      let controlGaps: unknown[] = [];
      let deadlineAlerts: unknown[] = [];
      if (deps.controlGapAnalyzer) {
        const analysis = await deps.controlGapAnalyzer.analyze({ incidents: input.incidents });
        controlGaps = analysis.controlGaps;
        deadlineAlerts = analysis.deadlineAlerts;
      }

      return {
        certin_drafts: certinDrafts,
        control_gaps: controlGaps,
        deadline_alerts: deadlineAlerts,
      };
    },
  };
}
