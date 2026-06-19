import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeSemgrepAdapter() {
  return {
    async scan(repos: string[]) {
      const findings: Array<{ source: "semgrep"; repo: string; raw: unknown }> = [];

      for (const repo of repos) {
        const { stdout } = await execFileAsync("semgrep", ["--config", "auto", "--json", repo]);
        findings.push({
          source: "semgrep",
          repo,
          raw: JSON.parse(stdout),
        });
      }

      return findings;
    },
  };
}
