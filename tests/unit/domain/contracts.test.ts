import { describe, expect, it } from "vitest";
import { parseStageOutput } from "../../../src/domain/contracts.js";

describe("stage output contracts", () => {
  it("validates discover output", () => {
    const out = parseStageOutput("discover", {
      assets: [{ id: "asset-1", kind: "ip", value: "1.1.1.1", criticality: "high" }],
      new_assets: ["asset-1"],
      inventory_delta: { added: 1, removed: 0 },
    });

    expect(out.new_assets).toEqual(["asset-1"]);
  });
});
