export type Role = "admin" | "soc_analyst" | "auditor" | "integrations_bot";

const permissions: Record<Role, string[]> = {
  admin: ["runs:create", "runs:read", "webhooks:ingest"],
  soc_analyst: ["runs:read", "webhooks:ingest"],
  auditor: ["runs:read"],
  integrations_bot: ["webhooks:ingest"],
};

export function can(role: Role, permission: string): boolean {
  return permissions[role]?.includes(permission) ?? false;
}
