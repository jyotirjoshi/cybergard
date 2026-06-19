import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeSqlmapAdapter() {
  return {
    async scan(urls: string[]) {
      const findings: unknown[] = [];

      for (const url of urls) {
        const { stdout } = await execFileAsync("sqlmap", ["-u", url, "--batch", "--answers=follow=Y", "--crawl=1"]);
        const lowered = stdout.toLowerCase();
        findings.push({
          source: "sqlmap",
          url,
          injectable: lowered.includes("is vulnerable") || lowered.includes("sql injection"),
          raw: stdout,
        });
      }

      return findings;
    },
  };
}
