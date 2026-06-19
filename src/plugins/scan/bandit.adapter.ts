import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeBanditAdapter() {
  return {
    async scan(repos: string[]) {
      const findings: unknown[] = [];

      for (const repo of repos) {
        const { stdout } = await execFileAsync("bandit", ["-r", repo, "-f", "json", "-q"]);
        try {
          findings.push(JSON.parse(stdout));
        } catch {
          findings.push({ source: "bandit", repo, raw: stdout });
        }
      }

      return findings;
    },
  };
}
