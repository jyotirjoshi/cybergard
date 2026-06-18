import { describe, expect, it } from "vitest";
import { makePipelineRunRepo } from "../../../src/infra/db/repositories/pipeline-run.repo";
import { makeFindingRepo } from "../../../src/infra/db/repositories/finding.repo";
import { getNextStage } from "../../../src/infra/queue/orchestrator";

describe("pipeline run repository", () => {
  it("creates a run with queued status", async () => {
    const repo = makePipelineRunRepo({
      query: async () => ({ rows: [{ id: "run-1", status: "queued" }] }),
    } as any);

    const run = await repo.createPipelineRun({
      tenantId: "tenant-a",
      scopeHash: "scope-a",
      scheduleWindow: "2026-06-18T00:00:00Z",
    });

    expect(run.status).toBe("queued");
  });

  it("returns existing run on duplicate create using unique-key conflict semantics", async () => {
    const existingRun = { id: "run-existing", status: "queued" };
    const repo = makePipelineRunRepo({
      query: async (sql: string) => {
        if (!/on conflict\s*\(tenant_id,\s*scope_hash,\s*schedule_window\)/i.test(sql)) {
          throw new Error("duplicate key value violates unique constraint");
        }
        return { rows: [existingRun] };
      },
    } as any);

    const run = await repo.createPipelineRun({
      tenantId: "tenant-a",
      scopeHash: "scope-a",
      scheduleWindow: "2026-06-18T00:00:00Z",
    });

    expect(run).toEqual(existingRun);
  });
});

describe("finding repository", () => {
  it("composes fingerprint from assetId+vulnKey+location+evidenceHash and inserts location", async () => {
    let capturedSql = "";
    let capturedParams: unknown[] = [];
    const repo = makeFindingRepo({
      query: async (sql: string, params?: unknown[]) => {
        capturedSql = sql;
        capturedParams = params ?? [];
        return { rows: [] };
      },
    } as any);

    await repo.insertNormalizedFinding({
      id: "finding-1",
      assetId: "asset-1",
      vulnKey: "CVE-2026-0001",
      severity: "high",
      cvss: 9.8,
      location: "pkg:npm/acme/lib@1.0.0",
      evidenceHash: "sha256:abc123",
      fingerprint: "opaque-caller-fingerprint",
    } as any);

    expect(capturedSql).toMatch(/findings_normalized/i);
    expect(capturedSql).toMatch(/location/i);
    expect(capturedParams[5]).toBe("pkg:npm/acme/lib@1.0.0");
    expect(capturedParams[6]).toBe("asset-1CVE-2026-0001pkg:npm/acme/lib@1.0.0sha256:abc123");
    expect(capturedParams[6]).not.toBe("opaque-caller-fingerprint");
  });
});

describe("orchestrator stage order", () => {
  it("walks through ordered stages", () => {
    expect(getNextStage("discover")).toBe("recon");
    expect(getNextStage("learn")).toBeNull();
  });
});
