export const STAGES = [
  "discover",
  "recon",
  "scan",
  "enrich",
  "prioritize",
  "ticket",
  "alert",
  "respond",
  "report",
  "comply",
  "learn",
] as const;

export type StageName = (typeof STAGES)[number];
