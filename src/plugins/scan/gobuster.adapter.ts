import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeGobusterAdapter(wordlistPath: string) {
  return {
    async scan(urls: string[]) {
      const findings: unknown[] = [];

      for (const url of urls) {
        const { stdout } = await execFileAsync("gobuster", ["dir", "-q", "-u", url, "-w", wordlistPath]);
        for (const line of stdout.split("\n")) {
          const value = line.trim();
          if (value) {
            findings.push({ source: "gobuster", url, path: value });
          }
        }
      }

      return findings;
    },
  };
}
