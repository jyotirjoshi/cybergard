import { describe, expect, it } from "vitest";
import { makeReconService } from "../../../src/stages/recon/recon.service";

describe("recon service", () => {
  it("marks malicious assets from threat feeds", async () => {
    const service = makeReconService({
      otx: { check: async () => ({ malicious: true, source: "otx" }) },
      abuseipdb: { check: async () => ({ malicious: true, source: "abuseipdb" }) },
      virustotal: { check: async () => ({ malicious: false, source: "virustotal" }) },
      urlhaus: { check: async () => ({ malicious: false, source: "urlhaus" }) },
    } as any);

    const out = await service.runReconStage({
      assets: [{ id: "asset-ip-1", kind: "ip", value: "1.1.1.1" }],
    });

    expect(out.malicious_assets).toContain("asset-ip-1");
    expect(out.block_candidates).toContain("1.1.1.1");
  });
});
