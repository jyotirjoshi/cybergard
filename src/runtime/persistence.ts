import { createHash } from "node:crypto";
import type { Asset } from "../domain/models.js";
import type { StageName } from "../domain/stages.js";

type AssetRepo = {
  upsertAssets: (assets: Asset[]) => Promise<number>;
};

type FindingRepo = {
  insertNormalizedFinding: (row: {
    id: string;
    assetId: string;
    vulnKey: string;
    severity: string;
    cvss: number;
    location: string;
    evidenceHash: string;
  }) => Promise<void>;
};

type StageOutputRepo = {
  upsertStageOutput: (runId: string, stage: StageName, output: unknown) => Promise<void>;
};

type IncidentRepo = {
  upsertIncidentRecord: (runId: string, payload: unknown) => Promise<void>;
};

type ReportRepo = {
  upsertReportRecord: (runId: string, payload: unknown) => Promise<void>;
};

type ComplianceRepo = {
  upsertComplianceRecord: (runId: string, payload: unknown) => Promise<void>;
};

type LearningRepo = {
  upsertLearningRecord: (runId: string, payload: unknown) => Promise<void>;
};

type AuditRepo = {
  insertAuditEvent: (event: {
    id: string;
    runId: string | null;
    actor: string;
    action: string;
    payload: unknown;
    chainHash: string;
  }) => Promise<void>;
};

export type PipelinePersistenceDeps = {
  assets: AssetRepo;
  findings: FindingRepo;
  stageOutputs: StageOutputRepo;
  incidents: IncidentRepo;
  reports: ReportRepo;
  compliance: ComplianceRepo;
  learning: LearningRepo;
  audit: AuditRepo;
};

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as JsonRecord;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function readString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function readNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
}

function normalizeSeverity(value: unknown): string {
  const raw = String(value ?? "").trim().toLowerCase();
  if (["critical", "high", "medium", "low"].includes(raw)) {
    return raw;
  }
  return "medium";
}

function defaultCvss(severity: string): number {
  if (severity === "critical") return 9.8;
  if (severity === "high") return 8.0;
  if (severity === "medium") return 5.5;
  return 3.1;
}

function shortHash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value ?? {})).digest("hex").slice(0, 16);
}

function normalizeFinding(item: unknown, index: number) {
  const row = asRecord(item) ?? {};
  const severity = normalizeSeverity(row.severity);
  const id = readString(row.id) ?? `finding-${index + 1}-${shortHash(row)}`;
  const location = readString(row.location) ?? `unknown-location-${index + 1}`;
  const vulnKey = readString(row.vulnKey) ?? readString(row.vuln_key) ?? `unknown-vuln-${index + 1}`;
  const evidenceHash = readString(row.evidenceHash) ?? readString(row.evidence_hash) ?? shortHash(row);
  const assetId = readString(row.assetId) ?? readString(row.asset_id) ?? `asset-${shortHash(location)}`;

  return {
    id,
    assetId,
    vulnKey,
    severity,
    cvss: readNumber(row.cvss) ?? defaultCvss(severity),
    location,
    evidenceHash,
  };
}

function summarizeStageOutput(stage: StageName, output: unknown): JsonRecord {
  const record = asRecord(output) ?? {};

  if (stage === "discover") {
    return {
      assets: asArray(record.assets).length,
      new_assets: asArray(record.new_assets).length,
    };
  }

  if (stage === "scan") {
    const stats = asRecord(record.dedupe_stats) ?? {};
    return {
      raw_findings: asArray(record.raw_findings).length,
      normalized_findings: asArray(record.normalized_findings).length,
      dedupe_input: readNumber(stats.input) ?? null,
      dedupe_output: readNumber(stats.output) ?? null,
    };
  }

  if (stage === "respond") {
    return {
      actions_taken: asArray(record.actions_taken).length,
      actions_failed: asArray(record.actions_failed).length,
      requires_manual: asArray(record.requires_manual).length,
    };
  }

  if (stage === "report") {
    return {
      report_ids: asArray(record.report_ids).length,
      pdf_artifacts: asArray(record.pdf_artifacts).length,
    };
  }

  if (stage === "comply") {
    return {
      certin_drafts: asArray(record.certin_drafts).length,
      control_gaps: asArray(record.control_gaps).length,
      deadline_alerts: asArray(record.deadline_alerts).length,
    };
  }

  if (stage === "learn") {
    return {
      training_batch_id: readString(record.training_batch_id),
    };
  }

  return {
    keys: Object.keys(record),
  };
}

function serializeError(error: unknown): JsonRecord {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  return {
    message: String(error),
  };
}

export function makeRunPersistence(deps: PipelinePersistenceDeps) {
  const chainByRun = new Map<string, string>();

  async function appendAuditEvent(runId: string, action: string, payload: unknown) {
    const previous = chainByRun.get(runId) ?? "";
    const chainHash = createHash("sha256")
      .update(`${previous}|${action}|${JSON.stringify(payload ?? {})}`)
      .digest("hex");
    chainByRun.set(runId, chainHash);

    await deps.audit.insertAuditEvent({
      id: `audit_${crypto.randomUUID()}`,
      runId,
      actor: "orchestrator-worker",
      action,
      payload,
      chainHash,
    });
  }

  return {
    async persistStageSuccess(runId: string, stage: StageName, output: unknown) {
      await deps.stageOutputs.upsertStageOutput(runId, stage, output);

      if (stage === "discover") {
        const record = asRecord(output) ?? {};
        const assets = asArray(record.assets) as Asset[];
        if (assets.length > 0) {
          await deps.assets.upsertAssets(assets);
        }
      }

      if (stage === "scan") {
        const record = asRecord(output) ?? {};
        const normalizedFindings = asArray(record.normalized_findings);
        for (const [index, finding] of normalizedFindings.entries()) {
          await deps.findings.insertNormalizedFinding(normalizeFinding(finding, index));
        }
      }

      if (stage === "respond") {
        const record = asRecord(output) ?? {};
        const actionFailures = asArray(record.actions_failed).length;
        const manualActions = asArray(record.requires_manual).length;
        if (actionFailures > 0 || manualActions > 0) {
          await deps.incidents.upsertIncidentRecord(runId, output);
        }
      }

      if (stage === "report") {
        await deps.reports.upsertReportRecord(runId, output);
      }

      if (stage === "comply") {
        await deps.compliance.upsertComplianceRecord(runId, output);
      }

      if (stage === "learn") {
        await deps.learning.upsertLearningRecord(runId, output);
      }

      await appendAuditEvent(runId, `stage.${stage}.completed`, summarizeStageOutput(stage, output));
    },

    async persistStageFailure(runId: string, stage: StageName, error: unknown) {
      await appendAuditEvent(runId, `stage.${stage}.failed`, serializeError(error));
    },

    async persistRunStatus(runId: string, status: string, payload: unknown) {
      await appendAuditEvent(runId, `run.${status}`, payload);
    },
  };
}
