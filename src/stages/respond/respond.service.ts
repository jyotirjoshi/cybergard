type Deps = {
  policy: { autoBlockEnabled: boolean };
  wazuh: { block: (target: string) => Promise<{ ok: boolean }> };
  firewall: { blockIp: (target: string) => Promise<{ ok: boolean }> };
};

export function makeRespondService(deps: Deps) {
  return {
    async runRespondStage(input: { block_candidates: string[] }) {
      const actionsTaken: any[] = [];
      const actionsFailed: any[] = [];
      const requiresManual: any[] = [];

      for (const candidate of input.block_candidates) {
        if (!deps.policy.autoBlockEnabled) {
          requiresManual.push({ target: candidate, reason: "policy-disabled" });
          continue;
        }

        const wazuhResult = await deps.wazuh.block(candidate);
        const firewallResult = await deps.firewall.blockIp(candidate);

        if (wazuhResult.ok && firewallResult.ok) {
          actionsTaken.push({ target: candidate, action: "blocked" });
        } else {
          actionsFailed.push({ target: candidate, action: "block" });
        }
      }

      return {
        actions_taken: actionsTaken,
        actions_failed: actionsFailed,
        requires_manual: requiresManual,
      };
    },
  };
}
