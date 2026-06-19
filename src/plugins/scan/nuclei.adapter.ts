import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeNucleiAdapter() {
  return {
    async scan(urls: string[]) {
      if (urls.length === 0) {
        return [];
      }

      const findings: unknown[] = [];
      for (const url of urls) {
        const { stdout } = await execFileAsync("nuclei", ["-jsonl", "-u", url]);
        findings.push(
          ...stdout
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => JSON.parse(line)),
        );
      }

      return findings;
    },
  };
}
