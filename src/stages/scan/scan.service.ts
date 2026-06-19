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
  nikto?: { scan: (urls: string[]) => Promise<ScanFinding[]> };
  gobuster?: { scan: (urls: string[]) => Promise<ScanFinding[]> };
  ffuf?: { scan: (urls: string[]) => Promise<ScanFinding[]> };
  sqlmap?: { scan: (urls: string[]) => Promise<ScanFinding[]> };
  wpscan?: { scan: (urls: string[]) => Promise<ScanFinding[]> };
  bandit?: { scan: (repos: string[]) => Promise<ScanFinding[]> };
  checkov?: { scan: (repos: string[]) => Promise<ScanFinding[]> };
  eslintSecurity?: { scan: (repos: string[]) => Promise<ScanFinding[]> };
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
        ...(deps.nikto ? await deps.nikto.scan(input.urls) : []),
        ...(deps.gobuster ? await deps.gobuster.scan(input.urls) : []),
        ...(deps.ffuf ? await deps.ffuf.scan(input.urls) : []),
        ...(deps.sqlmap ? await deps.sqlmap.scan(input.urls) : []),
        ...(deps.wpscan ? await deps.wpscan.scan(input.urls) : []),
        ...(await deps.trivy.scan(input.images)),
        ...(await deps.semgrep.scan(input.repos)),
        ...(deps.bandit ? await deps.bandit.scan(input.repos) : []),
        ...(deps.checkov ? await deps.checkov.scan(input.repos) : []),
        ...(deps.eslintSecurity ? await deps.eslintSecurity.scan(input.repos) : []),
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
