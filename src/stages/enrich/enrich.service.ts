import { request } from "undici";

type EnrichDeps = {
  nvdApiKey?: string;
  aiExplain: (finding: unknown) => Promise<string>;
};

type EnrichInput = {
  normalized_findings: Array<Record<string, unknown>>;
};

export function makeEnrichService(deps: EnrichDeps) {
  return {
    async runEnrichStage(input: EnrichInput) {
      const exploitRefs = new Set<string>();
      const patchRefs = new Set<string>();

      const enriched = await Promise.all(
        input.normalized_findings.map(async (finding) => {
          const vulnKey = String(finding.vulnKey ?? "");
          let nvdContext: unknown = null;

          if (vulnKey.startsWith("CVE-")) {
            const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=${encodeURIComponent(vulnKey)}`;
            const headers = deps.nvdApiKey ? { apiKey: deps.nvdApiKey } : undefined;
            const { body } = await request(url, headers ? { headers } : undefined);
            nvdContext = await body.json();
          }

          const explanation = await deps.aiExplain(finding);
          const patchRef = vulnKey ? `https://nvd.nist.gov/vuln/detail/${vulnKey}` : "";
          if (patchRef) {
            patchRefs.add(patchRef);
          }

          const exploitAvailable = Boolean(finding.exploitAvailable);
          if (exploitAvailable && vulnKey) {
            exploitRefs.add(`exploit://${vulnKey}`);
          }

          return {
            ...finding,
            nvdContext,
            explanation,
            patchRef,
            exploitAvailable,
          };
        }),
      );

      return {
        enriched_findings: enriched,
        exploit_refs: [...exploitRefs],
        patch_refs: [...patchRefs],
      };
    },
  };
}
