import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeWpscanAdapter() {
  return {
    async scan(urls: string[]) {
      const findings: unknown[] = [];

      for (const url of urls) {
        const { stdout } = await execFileAsync("wpscan", ["--url", url, "--format", "json", "--no-update"]);
        try {
          findings.push(JSON.parse(stdout));
        } catch {
          findings.push({ source: "wpscan", url, raw: stdout });
        }
      }

      return findings;
    },
  };
}
