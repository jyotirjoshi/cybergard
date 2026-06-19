import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeAmassAdapter() {
  return {
    async find(domains: string[]): Promise<string[]> {
      const discovered = new Set<string>();

      for (const domain of domains) {
        const { stdout } = await execFileAsync("amass", ["enum", "-passive", "-silent", "-d", domain]);
        for (const line of stdout.split("\n")) {
          const value = line.trim().toLowerCase();
          if (value.endsWith(`.${domain.toLowerCase()}`) || value === domain.toLowerCase()) {
            discovered.add(value);
          }
        }
      }

      return [...discovered];
    },
  };
}
