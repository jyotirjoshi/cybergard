import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

function extractDomainValues(stdout: string, domain: string): string[] {
  const pattern = new RegExp(`(?:[a-zA-Z0-9-]+\\.)+${domain.replace(/\./g, "\\.")}`, "gi");
  const values = new Set<string>();
  for (const match of stdout.matchAll(pattern)) {
    const value = String(match[0] ?? "").toLowerCase();
    if (value) {
      values.add(value);
    }
  }
  return [...values];
}

export function makeTheHarvesterAdapter() {
  return {
    async find(domains: string[]): Promise<string[]> {
      const discovered = new Set<string>();

      for (const domain of domains) {
        const { stdout } = await execFileAsync("theHarvester", ["-d", domain, "-b", "all"]);
        for (const value of extractDomainValues(stdout, domain)) {
          discovered.add(value);
        }
      }

      return [...discovered];
    },
  };
}
