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
});
