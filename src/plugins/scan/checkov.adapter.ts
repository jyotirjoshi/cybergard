import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeCheckovAdapter() {
  return {
    async scan(repos: string[]) {
      const findings: unknown[] = [];

      for (const repo of repos) {
        const { stdout } = await execFileAsync("checkov", ["-d", repo, "-o", "json"]);
        try {
          findings.push(JSON.parse(stdout));
        } catch {
          findings.push({ source: "checkov", repo, raw: stdout });
        }
      }

      return findings;
    },
  };
}
