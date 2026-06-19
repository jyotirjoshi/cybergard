export type ReconInput = {
  assets: Array<{ id: string; kind: "ip" | "domain"; value: string }>;
};

type ThreatCheckResult = {
  malicious: boolean;
  source: string;
};

type ReconDeps = {
  otx: { check: (indicator: string) => Promise<ThreatCheckResult> };
  abuseipdb: { check: (indicator: string) => Promise<ThreatCheckResult> };
  virustotal: { check: (indicator: string) => Promise<ThreatCheckResult> };
  urlhaus: { check: (indicator: string) => Promise<ThreatCheckResult> };
  phishtank?: { check: (indicator: string) => Promise<ThreatCheckResult> };
  hibp?: { check: (indicator: string) => Promise<ThreatCheckResult> };
  malwarebazaar?: { check: (indicator: string) => Promise<ThreatCheckResult> };
  misp?: { check: (indicator: string) => Promise<ThreatCheckResult> };
};

export function makeReconService(deps: ReconDeps) {
  return {
    async runReconStage(input: ReconInput) {
      const intelMatches: Array<{
        assetId: string;
        indicator: string;
        results: ThreatCheckResult[];
      }> = [];

      const maliciousAssets = new Set<string>();
      const blockCandidates = new Set<string>();

      for (const asset of input.assets) {
        const results = await Promise.all([
          deps.otx.check(asset.value),
          deps.abuseipdb.check(asset.value),
          deps.virustotal.check(asset.value),
          deps.urlhaus.check(asset.value),
          ...(deps.phishtank ? [deps.phishtank.check(asset.value)] : []),
          ...(deps.hibp ? [deps.hibp.check(asset.value)] : []),
          ...(deps.malwarebazaar ? [deps.malwarebazaar.check(asset.value)] : []),
          ...(deps.misp ? [deps.misp.check(asset.value)] : []),
        ]);

        intelMatches.push({
          assetId: asset.id,
          indicator: asset.value,
          results,
        });

        if (results.some((result) => result.malicious)) {
          maliciousAssets.add(asset.id);
          blockCandidates.add(asset.value);
        }
      }

      return {
        intel_matches: intelMatches,
        malicious_assets: [...maliciousAssets],
        block_candidates: [...blockCandidates],
      };
    },
  };
}
