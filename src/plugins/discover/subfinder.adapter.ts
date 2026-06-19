import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeSubfinderAdapter() {
  return {
    async find(domains: string[]): Promise<string[]> {
      const discovered = new Set<string>();

      for (const domain of domains) {
        const { stdout } = await execFileAsync("subfinder", ["-d", domain, "-silent"]);
        for (const line of stdout.split("\n")) {
          const value = line.trim();
          if (value) {
            discovered.add(value);
          }
        }
      }

      return [...discovered];
    },
  };
}
