import { describe, expect, it } from "vitest";
import { makeDiscoverService } from "../../../src/stages/discover/discover.service";

describe("discover service", () => {
  it("merges adapters and flags new assets", async () => {
    const service = makeDiscoverService({
      nmap: { scan: async () => [{ id: "asset-ip-1", kind: "ip", value: "1.1.1.1", criticality: "high" }] },
      subfinder: { find: async () => ["api.example.com"] },
      shodan: { lookup: async () => [{ ip: "1.1.1.1", port: 443 }] },
      existingAssetIds: new Set<string>(),
    } as any);

    const out = await service.runDiscoverStage({
      tenantId: "tenant-a",
      targets: ["1.1.1.1"],
      domains: ["example.com"],
    });

    expect(out.assets.length).toBeGreaterThan(0);
    expect(out.new_assets.length).toBeGreaterThan(0);
  });

  it("deduplicates domains from subfinder/amass/dnsrecon/theharvester", async () => {
    const service = makeDiscoverService({
      nmap: { scan: async () => [] },
      subfinder: { find: async () => ["api.example.com", "dev.example.com"] },
      amass: { find: async () => ["dev.example.com", "staging.example.com"] },
      dnsrecon: { find: async () => ["staging.example.com", "mail.example.com"] },
      theharvester: { find: async () => ["mail.example.com", "api.example.com"] },
      shodan: { lookup: async () => [] },
      existingAssetIds: new Set<string>(),
    } as any);

    const out = await service.runDiscoverStage({
      tenantId: "tenant-a",
      targets: [],
      domains: ["example.com"],
    });

    const domainValues = out.assets.filter((asset) => asset.kind === "domain").map((asset) => asset.value).sort();
    expect(domainValues).toEqual([
      "api.example.com",
      "dev.example.com",
      "mail.example.com",
      "staging.example.com",
    ]);
  });
});
