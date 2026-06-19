type Deps = {
  policy: { autoBlockEnabled: boolean };
  wazuh?: { block: (target: string) => Promise<{ ok: boolean; raw?: unknown }> };
  firewall?: { blockIp: (target: string) => Promise<{ ok: boolean; raw?: unknown }> };
  requireBothSystems?: boolean;
};

export function makeRespondService(deps: Deps) {
  const requireBothSystems = deps.requireBothSystems ?? true;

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

        if (!deps.wazuh && !deps.firewall) {
          requiresManual.push({ target: candidate, reason: "response-adapters-unconfigured" });
          continue;
        }

        let wazuhOk = !requireBothSystems;
        let firewallOk = !requireBothSystems;
        let wazuhError: string | null = null;
        let firewallError: string | null = null;

        if (deps.wazuh) {
          try {
            const wazuhResult = await deps.wazuh.block(candidate);
            wazuhOk = Boolean(wazuhResult.ok);
            if (!wazuhResult.ok) {
              wazuhError = "wazuh block returned non-ok";
            }
          } catch (error) {
            wazuhOk = false;
            wazuhError = error instanceof Error ? error.message : String(error);
          }
        }

        if (deps.firewall) {
          try {
            const firewallResult = await deps.firewall.blockIp(candidate);
            firewallOk = Boolean(firewallResult.ok);
            if (!firewallResult.ok) {
              firewallError = "firewall block returned non-ok";
            }
          } catch (error) {
            firewallOk = false;
            firewallError = error instanceof Error ? error.message : String(error);
          }
        }

        if (wazuhOk && firewallOk) {
          actionsTaken.push({ target: candidate, action: "blocked" });
        } else {
          actionsFailed.push({
            target: candidate,
            action: "block",
            errors: [wazuhError, firewallError].filter(Boolean),
          });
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
