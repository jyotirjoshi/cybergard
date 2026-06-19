export function makeComplyService() {
  return {
    async runComplyStage(input: { incidents: any[] }) {
      return {
        certin_drafts: input.incidents.map((incident, index) => ({
          id: `certin-${index + 1}`,
          incident,
        })),
        control_gaps: [],
        deadline_alerts: [],
      };
    },
  };
}
