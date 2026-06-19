import { describe, expect, it } from "vitest";
import { makeScanService } from "../../../src/stages/scan/scan.service";

describe("scan service", () => {
  it("deduplicates findings by fingerprint", async () => {
    const duplicate = {
      assetId: "asset-1",
      vulnKey: "CVE-2026-0001",
      location: "/login",
      evidenceHash: "abc",
      severity: "high",
      cvss: 8.1,
    };
    const service = makeScanService({
      zap: { scan: async () => [duplicate] },
      nuclei: { scan: async () => [duplicate] },
      trivy: { scan: async () => [] },
      semgrep: { scan: async () => [] },
    } as any);

    const out = await service.runScanStage({ urls: ["https://app.example.com"], repos: [], images: [] });
    expect(out.dedupe_stats.input).toBe(2);
    expect(out.dedupe_stats.output).toBe(1);
  });
});
