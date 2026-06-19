import { describe, expect, it } from "vitest";
import { makeRespondService } from "../../../src/stages/respond/respond.service";

describe("respond service", () => {
  it("requires manual review when adapters are not configured", async () => {
    const service = makeRespondService({
      policy: { autoBlockEnabled: true },
    });

    const out = await service.runRespondStage({ block_candidates: ["10.0.0.1"] });

    expect(out.actions_taken).toEqual([]);
    expect(out.actions_failed).toEqual([]);
    expect(out.requires_manual).toEqual([{ target: "10.0.0.1", reason: "response-adapters-unconfigured" }]);
  });

  it("captures adapter failures when auto-block is enabled", async () => {
    const service = makeRespondService({
      policy: { autoBlockEnabled: true },
      wazuh: {
        block: async () => ({ ok: true }),
      },
      firewall: {
        blockIp: async () => ({ ok: false }),
      },
    });

    const out = await service.runRespondStage({ block_candidates: ["10.0.0.2"] });

    expect(out.actions_taken).toEqual([]);
    expect(out.actions_failed).toHaveLength(1);
    expect(out.actions_failed[0]?.target).toBe("10.0.0.2");
  });
});
