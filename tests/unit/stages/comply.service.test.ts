import { describe, expect, it } from "vitest";
import { makeComplyService } from "../../../src/stages/comply/comply.service";

describe("comply service", () => {
  it("uses cert-in adapter and control-gap analyzer", async () => {
    const service = makeComplyService({
      certin: {
        createIncidentDraft: async (_incident, index) => ({ id: `draft-${index + 1}`, reference: `ref-${index + 1}` }),
      },
      controlGapAnalyzer: {
        analyze: async () => ({
          controlGaps: [{ control: "ISO-A.12", status: "missing" }],
          deadlineAlerts: [{ deadline: "2026-07-01", type: "cert-in" }],
        }),
      },
    });

    const out = await service.runComplyStage({ incidents: [{ id: "inc-1" }, { id: "inc-2" }] });

    expect(out.certin_drafts).toHaveLength(2);
    expect(out.certin_drafts[0]?.id).toBe("draft-1");
    expect(out.control_gaps).toEqual([{ control: "ISO-A.12", status: "missing" }]);
    expect(out.deadline_alerts).toEqual([{ deadline: "2026-07-01", type: "cert-in" }]);
  });
});
