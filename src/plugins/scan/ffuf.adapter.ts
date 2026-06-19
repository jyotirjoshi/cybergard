import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeFfufAdapter(wordlistPath: string) {
  return {
    async scan(urls: string[]) {
      const findings: unknown[] = [];

      for (const url of urls) {
        const target = `${url.replace(/\/+$/, "")}/FUZZ`;
        const { stdout } = await execFileAsync("ffuf", [
          "-u",
          target,
          "-w",
          wordlistPath,
          "-of",
          "json",
          "-o",
          "-",
        ]);

        try {
          const parsed = JSON.parse(stdout) as { results?: Array<{ url?: string; status?: number }> };
          for (const result of parsed.results ?? []) {
            findings.push({ source: "ffuf", url: result.url ?? target, status: result.status ?? null });
          }
        } catch {
          findings.push({ source: "ffuf", target, raw: stdout });
        }
      }

      return findings;
    },
  };
}
