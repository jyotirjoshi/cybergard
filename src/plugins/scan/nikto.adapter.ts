import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeNiktoAdapter() {
  return {
    async scan(urls: string[]) {
      const findings: unknown[] = [];

      for (const url of urls) {
        const { stdout } = await execFileAsync("nikto", ["-h", url, "-Format", "json", "-output", "-"]);
        try {
          findings.push(JSON.parse(stdout));
        } catch {
          findings.push({ source: "nikto", url, raw: stdout });
        }
      }

      return findings;
    },
  };
}
