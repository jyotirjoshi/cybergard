import { describe, expect, it } from "vitest";
import { makeRespondService } from "../../../src/stages/respond/respond.service";

describe("respond policy gate", () => {
  it("blocks auto-action when policy disabled", async () => {
    const service = makeRespondService({
      policy: { autoBlockEnabled: false },
      wazuh: { block: async () => ({ ok: true }) },
      firewall: { blockIp: async () => ({ ok: true }) },
    } as any);
    const out = await service.runRespondStage({ block_candidates: ["1.1.1.1"] });
    expect(out.requires_manual.length).toBe(1);
  });
});
