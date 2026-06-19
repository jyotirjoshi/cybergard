import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeTrivyAdapter() {
  return {
    async scan(images: string[]) {
      const findings: Array<{ source: "trivy"; image: string; raw: unknown }> = [];

      for (const image of images) {
        const { stdout } = await execFileAsync("trivy", ["image", "--format", "json", image]);
        findings.push({
          source: "trivy",
          image,
          raw: JSON.parse(stdout),
        });
      }

      return findings;
    },
  };
}
