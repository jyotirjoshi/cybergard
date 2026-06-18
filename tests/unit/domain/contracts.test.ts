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

  it("rejects normalized findings without location", () => {
    expect(() =>
      parseStageOutput("scan", {
        raw_findings: [],
        normalized_findings: [
          {
            id: "finding-1",
            assetId: "asset-1",
            vulnKey: "CVE-2026-0001",
            severity: "high",
            cvss: 8.1,
            evidenceHash: "hash-1",
          },
        ],
        dedupe_stats: { input: 1, output: 1 },
      }),
    ).toThrow();
  });
});
