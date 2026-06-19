import { describe, expect, it } from "vitest";
import { makeRunPersistence } from "../../../src/runtime/persistence";

function makeDeps() {
  const calls = {
    assets: [] as unknown[],
    findings: [] as unknown[],
    stageOutputs: [] as unknown[],
    incidents: [] as unknown[],
    reports: [] as unknown[],
    compliance: [] as unknown[],
    learning: [] as unknown[],
    audit: [] as unknown[],
  };

  return {
    calls,
    deps: {
      assets: {
        upsertAssets: async (assets: unknown) => {
          calls.assets.push(assets);
          return Array.isArray(assets) ? assets.length : 0;
        },
      },
      findings: {
        insertNormalizedFinding: async (row: unknown) => {
          calls.findings.push(row);
        },
      },
      stageOutputs: {
        upsertStageOutput: async (runId: string, stage: string, output: unknown) => {
          calls.stageOutputs.push({ runId, stage, output });
        },
      },
      incidents: {
        upsertIncidentRecord: async (runId: string, payload: unknown) => {
          calls.incidents.push({ runId, payload });
        },
      },
      reports: {
        upsertReportRecord: async (runId: string, payload: unknown) => {
          calls.reports.push({ runId, payload });
        },
      },
      compliance: {
        upsertComplianceRecord: async (runId: string, payload: unknown) => {
          calls.compliance.push({ runId, payload });
        },
      },
      learning: {
        upsertLearningRecord: async (runId: string, payload: unknown) => {
          calls.learning.push({ runId, payload });
        },
      },
      audit: {
        insertAuditEvent: async (event: unknown) => {
          calls.audit.push(event);
        },
      },
    },
  };
}

describe("run persistence", () => {
  it("persists discover assets and stage output", async () => {
    const { calls, deps } = makeDeps();
    const persistence = makeRunPersistence(deps as any);

    await persistence.persistStageSuccess("run-1", "discover", {
      assets: [{ id: "asset-1", kind: "ip", value: "1.1.1.1", criticality: "high" }],
      new_assets: ["asset-1"],
    });

    expect(calls.stageOutputs).toHaveLength(1);
    expect(calls.assets).toHaveLength(1);
    expect(calls.audit).toHaveLength(1);
  });

  it("normalizes and persists scan findings", async () => {
    const { calls, deps } = makeDeps();
    const persistence = makeRunPersistence(deps as any);

    await persistence.persistStageSuccess("run-2", "scan", {
      normalized_findings: [
        {
          id: "finding-1",
          assetId: "asset-1",
          vulnKey: "CVE-2026-1000",
          severity: "high",
          cvss: 8.8,
          location: "/login",
          evidenceHash: "abc",
        },
      ],
    });

    expect(calls.findings).toHaveLength(1);
    expect(calls.stageOutputs).toHaveLength(1);
    expect(calls.audit).toHaveLength(1);
  });

  it("persists incident/report/compliance/learning domain records", async () => {
    const { calls, deps } = makeDeps();
    const persistence = makeRunPersistence(deps as any);

    await persistence.persistStageSuccess("run-3", "respond", {
      actions_taken: [],
      actions_failed: [{ target: "1.1.1.1" }],
      requires_manual: [],
    });
    await persistence.persistStageSuccess("run-3", "report", {
      report_ids: ["report-1"],
      pdf_artifacts: ["artifact://reports/run-3.pdf"],
    });
    await persistence.persistStageSuccess("run-3", "comply", { certin_drafts: [] });
    await persistence.persistStageSuccess("run-3", "learn", { training_batch_id: "batch-1" });

    expect(calls.incidents).toHaveLength(1);
    expect(calls.reports).toHaveLength(1);
    expect(calls.compliance).toHaveLength(1);
    expect(calls.learning).toHaveLength(1);
    expect(calls.audit.length).toBeGreaterThanOrEqual(4);
  });
});
