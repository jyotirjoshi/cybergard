import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { Asset } from "../../domain/models.js";

const execFileAsync = promisify(execFile);

function makeAssetId(target: string, index: number): string {
  const safeTarget = target.replace(/[^a-zA-Z0-9]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  return `asset-ip-${safeTarget || index + 1}`;
}

export type NmapScanAsset = Asset & { kind: "ip" };

export function makeNmapAdapter() {
  return {
    async scan(targets: string[]): Promise<NmapScanAsset[]> {
      if (targets.length === 0) {
        return [];
      }

      await execFileAsync("nmap", ["-oX", "-", "-sV", "-O", ...targets]);

      return targets.map((value, index) => ({
        id: makeAssetId(value, index),
        kind: "ip",
        value,
        criticality: "high",
      }));
    },
  };
}
