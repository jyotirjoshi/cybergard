import type { Asset } from "../../domain/models.js";
import type { ShodanObservation } from "../../plugins/discover/shodan.adapter.js";

export type DiscoverInput = {
  tenantId: string;
  targets: string[];
  domains: string[];
};

export type DiscoverOutput = {
  assets: Asset[];
  new_assets: string[];
  inventory_delta: {
    added: number;
    removed: number;
  };
  shodan_observations: ShodanObservation[];
};

type DiscoverDeps = {
  nmap: {
    scan: (targets: string[]) => Promise<Array<{ id: string; kind: "ip"; value: string; criticality: "high" }>>;
  };
  subfinder: {
    find: (domains: string[]) => Promise<string[]>;
  };
  amass?: {
    find: (domains: string[]) => Promise<string[]>;
  };
  dnsrecon?: {
    find: (domains: string[]) => Promise<string[]>;
  };
  theharvester?: {
    find: (domains: string[]) => Promise<string[]>;
  };
  shodan: {
    lookup: (ip: string) => Promise<ShodanObservation[]>;
  };
  existingAssetIds: Set<string>;
};

function makeDomainAssetId(value: string, index: number): string {
  const safeDomain = value.replace(/[^a-zA-Z0-9]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  return `asset-domain-${safeDomain || index + 1}`;
}

export function makeDiscoverService(deps: DiscoverDeps) {
  return {
    async runDiscoverStage(input: DiscoverInput): Promise<DiscoverOutput> {
      const ipAssets = await deps.nmap.scan(input.targets);
      const [subfinderDomains, amassDomains, dnsreconDomains, harvesterDomains] = await Promise.all([
        deps.subfinder.find(input.domains),
        deps.amass?.find(input.domains) ?? Promise.resolve([]),
        deps.dnsrecon?.find(input.domains) ?? Promise.resolve([]),
        deps.theharvester?.find(input.domains) ?? Promise.resolve([]),
      ]);
      const shodanData = await Promise.all(input.targets.map((ip) => deps.shodan.lookup(ip)));
      const discoveredDomains = new Set([
        ...subfinderDomains,
        ...amassDomains,
        ...dnsreconDomains,
        ...harvesterDomains,
      ]);

      const domainAssets: Asset[] = [...discoveredDomains].map((value, index) => ({
        id: makeDomainAssetId(value, index),
        kind: "domain",
        value,
        criticality: "medium",
      }));

      const byId = new Map<string, Asset>();
      for (const asset of [...ipAssets, ...domainAssets]) {
        byId.set(asset.id, asset);
      }

      const assets = [...byId.values()];
      const newAssets = assets.filter((asset) => !deps.existingAssetIds.has(asset.id)).map((asset) => asset.id);

      return {
        assets,
        new_assets: newAssets,
        inventory_delta: {
          added: newAssets.length,
          removed: 0,
        },
        shodan_observations: shodanData.flat(),
      };
    },
  };
}
