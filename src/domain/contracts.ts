import { z } from "zod";
import type { Asset, Criticality, Finding } from "./models.js";
import type { StageName } from "./stages.js";

const criticalitySchema = z.enum(["low", "medium", "high", "critical"]);

const assetSchema: z.ZodType<Asset> = z.object({
  id: z.string(),
  kind: z.enum(["ip", "domain", "url", "service"]),
  value: z.string(),
  criticality: criticalitySchema,
});

const findingSchema: z.ZodType<Finding> = z.object({
  id: z.string(),
  asset_id: z.string(),
  vuln_key: z.string(),
  location: z.string(),
  severity: criticalitySchema,
  cvss: z.number(),
  evidence_hash: z.string(),
});

const stageOutputSchemas = {
  discover: z.object({
    assets: z.array(assetSchema),
    new_assets: z.array(z.string()),
    inventory_delta: z.object({ added: z.number(), removed: z.number() }),
  }),
  recon: z.object({
    intel_matches: z.array(z.unknown()),
    malicious_assets: z.array(z.string()),
    block_candidates: z.array(z.string()),
  }),
  scan: z.object({
    raw_findings: z.array(z.unknown()),
    normalized_findings: z.array(findingSchema),
    dedupe_stats: z.object({ input: z.number(), output: z.number() }),
  }),
  enrich: z.object({
    enriched_findings: z.array(findingSchema),
    exploit_refs: z.array(z.string()),
    patch_refs: z.array(z.string()),
  }),
  prioritize: z.object({
    priority_queue: z.array(z.unknown()),
    p1_p2_count: z.number(),
    scoring_trace: z.array(z.unknown()),
  }),
  ticket: z.object({
    created_tickets: z.array(z.unknown()),
    ticket_failures: z.array(z.unknown()),
  }),
  alert: z.object({
    alert_dispatches: z.array(z.unknown()),
    unacked_critical: z.array(z.unknown()),
  }),
  respond: z.object({
    actions_taken: z.array(z.unknown()),
    actions_failed: z.array(z.unknown()),
    requires_manual: z.array(z.unknown()),
  }),
  report: z.object({
    report_ids: z.array(z.string()),
    pdf_artifacts: z.array(z.string()),
    dashboard_payload: z.unknown(),
  }),
  comply: z.object({
    certin_drafts: z.array(z.unknown()),
    control_gaps: z.array(z.unknown()),
    deadline_alerts: z.array(z.unknown()),
  }),
  learn: z.object({
    training_batch_id: z.string(),
    feedback_stats: z.unknown(),
    model_update_request: z.unknown(),
  }),
} as const satisfies Record<StageName, z.ZodTypeAny>;

export type StageInputMap = {
  [K in keyof typeof stageOutputSchemas]: z.input<(typeof stageOutputSchemas)[K]>;
};

export type StageOutputMap = {
  [K in keyof typeof stageOutputSchemas]: z.output<(typeof stageOutputSchemas)[K]>;
};

export function parseStageOutput<S extends StageName>(stage: S, payload: unknown): StageOutputMap[S] {
  return stageOutputSchemas[stage].parse(payload) as StageOutputMap[S];
}
