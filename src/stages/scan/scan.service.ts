export type ScanInput = {
  urls: string[];
  repos: string[];
  images: string[];
};

export type ScanFinding = {
  assetId: string;
  vulnKey: string;
  location: string;
  evidenceHash: string;
  severity: string;
  cvss: number;
};

export type NormalizedFinding = ScanFinding & {
  fingerprint: string;
};

type ScanDeps = {
  zap: { scan: (urls: string[]) => Promise<ScanFinding[]> };
  nuclei: { scan: (urls: string[]) => Promise<ScanFinding[]> };
  trivy: { scan: (images: string[]) => Promise<ScanFinding[]> };
  semgrep: { scan: (repos: string[]) => Promise<ScanFinding[]> };
};

export function buildFingerprint(assetId: string, vulnKey: string, location: string, evidenceHash: string): string {
  return `${assetId}${vulnKey}${location}${evidenceHash}`;
}

export function makeScanService(deps: ScanDeps) {
  return {
    async runScanStage(input: ScanInput): Promise<{
      raw_findings: ScanFinding[];
      normalized_findings: NormalizedFinding[];
      dedupe_stats: { input: number; output: number };
    }> {
      const rawFindings = [
        ...(await deps.zap.scan(input.urls)),
        ...(await deps.nuclei.scan(input.urls)),
        ...(await deps.trivy.scan(input.images)),
        ...(await deps.semgrep.scan(input.repos)),
      ];

      const seen = new Set<string>();
      const normalized: NormalizedFinding[] = [];

      for (const finding of rawFindings) {
        const fingerprint = buildFingerprint(
          finding.assetId,
          finding.vulnKey,
          finding.location,
          finding.evidenceHash,
        );

        if (seen.has(fingerprint)) {
          continue;
        }

        seen.add(fingerprint);
        normalized.push({ ...finding, fingerprint });
      }

      return {
        raw_findings: rawFindings,
        normalized_findings: normalized,
        dedupe_stats: {
          input: rawFindings.length,
          output: normalized.length,
        },
      };
    },
  };
}
