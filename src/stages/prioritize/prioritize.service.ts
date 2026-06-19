type Criticality = "low" | "medium" | "high" | "critical";
type Priority = "P1" | "P2" | "P3" | "P4";

function criticalityWeight(value: Criticality): number {
  if (value === "critical") {
    return 1.0;
  }
  if (value === "high") {
    return 0.75;
  }
  if (value === "medium") {
    return 0.5;
  }
  return 0.25;
}

export function computePriority(cvss: number, exploitAvailable: boolean, assetCriticality: Criticality): Priority {
  const score = cvss * 0.6 + (exploitAvailable ? 10 : 0) * 0.25 + criticalityWeight(assetCriticality) * 10 * 0.15;

  if (score >= 8.5) {
    return "P1";
  }
  if (score >= 7.0) {
    return "P2";
  }
  if (score >= 5.0) {
    return "P3";
  }
  return "P4";
}

type PrioritizeInput = {
  enriched_findings: Array<Record<string, unknown>>;
};

export function makePrioritizeService() {
  return {
    async runPrioritizeStage(input: PrioritizeInput) {
      const priorityQueue: Array<Record<string, unknown> & { priority: Priority }> =
        input.enriched_findings.map((finding) => {
          const priority = computePriority(
            Number(finding.cvss ?? 0),
            Boolean(finding.exploitAvailable),
            (finding.assetCriticality as Criticality | undefined) ?? "medium",
          );

          return {
            ...finding,
            priority,
          };
        });

      const p1p2 = priorityQueue.filter((item) => item.priority === "P1" || item.priority === "P2");

      return {
        priority_queue: priorityQueue,
        p1_p2_count: p1p2.length,
        scoring_trace: priorityQueue.map((item) => ({
          findingId: item["id"] ?? null,
          priority: item.priority,
        })),
      };
    },
  };
}
