import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

function collectCandidates(stdout: string, domain: string): string[] {
  const candidates = new Set<string>();
  const loweredDomain = domain.toLowerCase();

  for (const line of stdout.split("\n")) {
    const normalized = line.trim().toLowerCase();
    if (!normalized) continue;

    const tokens = normalized.split(/\s+/g);
    for (const token of tokens) {
      const value = token.replace(/[^\w.-]/g, "");
      if (!value) continue;
      if (value === loweredDomain || value.endsWith(`.${loweredDomain}`)) {
        candidates.add(value);
      }
    }
  }

  return [...candidates];
}

export function makeDnsreconAdapter() {
  return {
    async find(domains: string[]): Promise<string[]> {
      const discovered = new Set<string>();

      for (const domain of domains) {
        const { stdout } = await execFileAsync("dnsrecon", ["-d", domain, "-t", "std"]);
        for (const candidate of collectCandidates(stdout, domain)) {
          discovered.add(candidate);
        }
      }

      return [...discovered];
    },
  };
}
