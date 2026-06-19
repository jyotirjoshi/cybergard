export type TenantPolicy = {
  autoBlockEnabled: boolean;
  consentIntrusiveScan: boolean;
};

export function allowAutoBlock(policy: TenantPolicy): boolean {
  return policy.autoBlockEnabled === true;
}

export function allowIntrusiveScan(policy: TenantPolicy): boolean {
  return policy.consentIntrusiveScan === true;
}
