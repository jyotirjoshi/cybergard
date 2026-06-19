import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeEslintSecurityAdapter() {
  return {
    async scan(repos: string[]) {
      const findings: unknown[] = [];

      for (const repo of repos) {
        const { stdout } = await execFileAsync("eslint", [repo, "--format", "json"]);
        try {
          findings.push(JSON.parse(stdout));
        } catch {
          findings.push({ source: "eslint-security", repo, raw: stdout });
        }
      }

      return findings;
    },
  };
}
