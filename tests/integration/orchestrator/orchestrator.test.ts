import { describe, expect, it } from "vitest";
import { makePipelineRunRepo } from "../../../src/infra/db/repositories/pipeline-run.repo";
import { makeFindingRepo } from "../../../src/infra/db/repositories/finding.repo";
import { buildRunIdempotencyKey } from "../../../src/infra/queue/idempotency-lock";
import {
  enqueuePipelineRunWithDeps,
  getNextStage,
  runOrchestrator,
  runOrchestratorWithStatus,
} from "../../../src/infra/queue/orchestrator";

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

describe("enqueue pipeline run", () => {
  it("builds idempotency key as tenant+scope+window with literal plus delimiters", () => {
    const key = buildRunIdempotencyKey({
      tenantId: "tenant-a",
      scopeHash: "scope-a",
      scheduleWindow: "2026-06-18T00:00:00Z",
    });

    expect(key).toBe("tenant-a+scope-a+2026-06-18T00:00:00Z");
  });

  it("derives deterministic run ids and enqueues once for repeated same input", async () => {
    const calls: Array<{ name: string; payload: unknown; options: unknown }> = [];
    const acquires: Array<{ key: string; ttlMs: number }> = [];
    const releases: string[] = [];
    const pipelineQueue = {
      add: async (name: string, payload: unknown, options: unknown) => {
        calls.push({ name, payload, options });
        return { id: "job-1" };
      },
    };
    const idempotencyLock = {
      acquire: async (key: string, ttlMs: number) => {
        acquires.push({ key, ttlMs });
        return acquires.length === 1;
      },
      release: async (key: string) => {
        releases.push(key);
      },
    };

    const input = {
      tenantId: "tenant-a",
      scopeHash: "scope-a",
      scheduleWindow: "2026-06-18T00:00:00Z",
    };

    const first = await enqueuePipelineRunWithDeps(input, { pipelineQueue, idempotencyLock });
    const second = await enqueuePipelineRunWithDeps(input, { pipelineQueue, idempotencyLock });

    expect(first.runId).toBe(second.runId);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.name).toBe("pipeline.run");
    expect(calls[0]?.payload).toEqual({ ...input, runId: first.runId });
    expect(calls[0]?.options).toEqual({ jobId: first.runId });
    expect(acquires).toEqual([
      { key: buildRunIdempotencyKey(input), ttlMs: 30_000 },
      { key: buildRunIdempotencyKey(input), ttlMs: 30_000 },
    ]);
    expect(releases).toEqual([]);
  });

  it("returns deterministic runId and skips queue add when lock is not acquired", async () => {
    const addCalls: Array<unknown> = [];
    const pipelineQueue = {
      add: async (...args: unknown[]) => {
        addCalls.push(args);
        return { id: "job-1" };
      },
    };
    const idempotencyLock = {
      acquire: async () => false,
      release: async () => undefined,
    };
    const input = {
      tenantId: "tenant-a",
      scopeHash: "scope-a",
      scheduleWindow: "2026-06-18T00:00:00Z",
    };

    const result = await enqueuePipelineRunWithDeps(input, { pipelineQueue, idempotencyLock });

    expect(result.runId).toBeTruthy();
    expect(addCalls).toHaveLength(0);
  });

  it("acquires lock and enqueues without releasing lock on success", async () => {
    const callOrder: string[] = [];
    const input = {
      tenantId: "tenant-a",
      scopeHash: "scope-a",
      scheduleWindow: "2026-06-18T00:00:00Z",
    };
    const idempotencyKey = buildRunIdempotencyKey(input);
    const pipelineQueue = {
      add: async () => {
        callOrder.push("add");
        return { id: "job-1" };
      },
    };
    const idempotencyLock = {
      acquire: async (key: string, ttlMs: number) => {
        expect(key).toBe(idempotencyKey);
        expect(ttlMs).toBe(30_000);
        callOrder.push("acquire");
        return true;
      },
      release: async (key: string) => {
        expect(key).toBe(idempotencyKey);
        callOrder.push("release");
      },
    };

    await enqueuePipelineRunWithDeps(input, { pipelineQueue, idempotencyLock });

    expect(callOrder).toEqual(["acquire", "add"]);
  });

  it("releases lock when enqueue fails so retry path can recover", async () => {
    const callOrder: string[] = [];
    const input = {
      tenantId: "tenant-a",
      scopeHash: "scope-a",
      scheduleWindow: "2026-06-18T00:00:00Z",
    };
    const idempotencyKey = buildRunIdempotencyKey(input);
    const pipelineQueue = {
      add: async () => {
        callOrder.push("add");
        throw new Error("queue add failed");
      },
    };
    const idempotencyLock = {
      acquire: async (key: string, ttlMs: number) => {
        expect(key).toBe(idempotencyKey);
        expect(ttlMs).toBe(30_000);
        callOrder.push("acquire");
        return true;
      },
      release: async (key: string) => {
        expect(key).toBe(idempotencyKey);
        callOrder.push("release");
      },
    };

    await expect(enqueuePipelineRunWithDeps(input, { pipelineQueue, idempotencyLock })).rejects.toThrow(
      "queue add failed",
    );

    expect(callOrder).toEqual(["acquire", "add", "release"]);
  });
});

describe("orchestrator failure policy", () => {
  it("marks degraded and manual review when discover/recon/scan fails", async () => {
    const degraded: string[] = [];
    const result = await runOrchestratorWithStatus(
      {
        runStage: async (_runId, stage) => {
          if (stage === "discover") throw new Error("discover failed");
          return {} as any;
        },
        onDegraded: ({ stage }) => degraded.push(stage),
      },
      "run-1",
    );

    expect(result.degraded).toBe(true);
    expect(result.manualReview).toBe(true);
    expect(degraded).toEqual(["discover"]);
  });

  it("retries ticket/alert once and escalates", async () => {
    const attempts: Record<string, number> = { ticket: 0, alert: 0 };
    const escalations: string[] = [];

    const result = await runOrchestratorWithStatus(
      {
        runStage: async (_runId, stage) => {
          if (stage === "ticket") {
            attempts.ticket += 1;
            if (attempts.ticket === 1) throw new Error("ticket failed");
          }
          if (stage === "alert") {
            attempts.alert += 1;
            if (attempts.alert === 1) throw new Error("alert failed");
          }
          return {} as any;
        },
        onEscalation: ({ stage }) => escalations.push(stage),
      },
      "run-2",
    );

    expect(attempts.ticket).toBe(2);
    expect(attempts.alert).toBe(2);
    expect(escalations).toEqual(["ticket", "alert"]);
    expect(result.escalatedStages).toEqual(["ticket", "alert"]);
  });

  it("records escalation events even when escalation hook is not provided", async () => {
    const attempts: Record<string, number> = { ticket: 0, alert: 0 };

    const result = await runOrchestratorWithStatus(
      {
        runStage: async (_runId, stage) => {
          if (stage === "ticket") {
            attempts.ticket += 1;
            if (attempts.ticket === 1) throw new Error("ticket failed");
          }
          if (stage === "alert") {
            attempts.alert += 1;
            if (attempts.alert === 1) throw new Error("alert failed");
          }
          return {} as any;
        },
      },
      "run-4",
    );

    expect(result.escalatedStages).toEqual(["ticket", "alert"]);
    expect(result.escalationEvents).toHaveLength(2);
    expect(result.escalationEvents.map((event) => event.runId)).toEqual(["run-4", "run-4"]);
    expect(result.escalationEvents.map((event) => event.stage)).toEqual(["ticket", "alert"]);
    expect(result.escalationEvents[0]?.error).toBeInstanceOf(Error);
    expect(result.escalationEvents[1]?.error).toBeInstanceOf(Error);
  });

  it("continues to retry escalated stage when escalation hook throws", async () => {
    let ticketAttempts = 0;

    const result = await runOrchestratorWithStatus(
      {
        runStage: async (_runId, stage) => {
          if (stage === "ticket") {
            ticketAttempts += 1;
            if (ticketAttempts === 1) throw new Error("ticket failed");
          }
          return {} as any;
        },
        onEscalation: () => {
          throw new Error("escalation hook failed");
        },
      },
      "run-6",
    );

    expect(ticketAttempts).toBe(2);
    expect(result.escalatedStages).toContain("ticket");
  });

  it("triggers incident hook when respond fails", async () => {
    const incidents: string[] = [];

    const result = await runOrchestratorWithStatus(
      {
        runStage: async (_runId, stage) => {
          if (stage === "respond") throw new Error("respond failed");
          return {} as any;
        },
        onIncident: ({ stage }) => incidents.push(stage),
      },
      "run-3",
    );

    expect(incidents).toEqual(["respond"]);
    expect(result.incidentStages).toEqual(["respond"]);
  });

  it("records incident details when respond fails even without incident hook", async () => {
    const result = await runOrchestratorWithStatus(
      {
        runStage: async (_runId, stage) => {
          if (stage === "respond") throw new Error("respond failed");
          return {} as any;
        },
      },
      "run-5",
    );

    expect(result.incidentStages).toEqual(["respond"]);
    expect(result.incidentEvents).toHaveLength(1);
    expect(result.incidentEvents[0]?.runId).toBe("run-5");
    expect(result.incidentEvents[0]?.stage).toBe("respond");
    expect(result.incidentEvents[0]?.error).toBeInstanceOf(Error);
  });

  it("exposes task contract runOrchestrator(ctx, runId) => Promise<void>", async () => {
    const observed: string[] = [];
    const result = await runOrchestrator(
      {
        runStage: async (_runId, stage) => {
          observed.push(stage);
          return {} as any;
        },
      },
      "run-contract",
    );

    expect(result).toBeUndefined();
    expect(observed[0]).toBe("discover");
  });
});
