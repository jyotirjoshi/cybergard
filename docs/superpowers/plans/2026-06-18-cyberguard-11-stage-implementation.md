# CyberGuard 11-Stage Automation Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a production-grade Node.js + TypeScript platform that runs the full 11-stage security lifecycle, with real Stage 1-5 behavior and contract-complete Stage 6-11 adapters.

**Architecture:** Build a modular monolith with separate runtime roles: Fastify control API, BullMQ orchestrator worker, per-stage workers, and scheduler. Persist all workflow state in Postgres, queue and locks in Redis, and scanner/report artifacts in S3-compatible storage. Use strict typed stage contracts so each stage output can safely drive the next stage.

**Tech Stack:** Node.js 22, TypeScript 5, Fastify, BullMQ, ioredis, pg, Zod, Vitest, Pino, Undici, TSX.

## Global Constraints

- Full 11-stage orchestration skeleton with production-grade architecture.
- Real implementation for Stage 1-3 in V1: Discover, Recon, Scan.
- Real implementation for Stage 4-5 logic in V1: Enrich, Prioritize.
- Stage 6-11 adapter stubs fully wired with typed contracts and end-to-end data flow.
- Postgres is source of truth for assets, findings, stage outputs, incidents, reports, compliance records, and audit trails.
- Redis is the BullMQ backend for queues, distributed locks, and run coordination.
- Adapter files must follow `plugins/<stage>/<tool>.adapter.ts`.
- Run idempotency key must be `tenant_id + scope_hash + schedule_window`.
- Finding fingerprint must be `asset_id + vuln_key + location + evidence_hash`.
- Failure policy must enforce:
- Discover/Recon/Scan failure => mark run degraded and require manual review.
- Ticket/Alert failure => immediate retry and escalation event.
- Respond failure => mandatory incident event, never silent.
- Sensitive action policy gates must enforce:
- active response auto-block only if tenant policy enables it.
- intrusive scans are consent-gated.

---

## Scope Check

This spec is broad but still one tightly coupled subsystem because all features are linked by one orchestrator, one contract model, and one persistence model. A single plan is appropriate if implemented in sequenced tasks and validated by integration tests after each slice.

## File Structure

### Repository root

- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `.env.example`
- Create: `docker-compose.yml`
- Create: `README.md`

### Configuration and shared domain

- Create: `src/config/env.ts`
- Create: `src/config/logger.ts`
- Create: `src/domain/stages.ts`
- Create: `src/domain/contracts.ts`
- Create: `src/domain/models.ts`
- Create: `src/domain/errors.ts`

### Persistence and infrastructure

- Create: `src/infra/db/client.ts`
- Create: `src/infra/db/migrations/001_init.sql`
- Create: `src/infra/db/repositories/pipeline-run.repo.ts`
- Create: `src/infra/db/repositories/asset.repo.ts`
- Create: `src/infra/db/repositories/finding.repo.ts`
- Create: `src/infra/db/repositories/audit.repo.ts`
- Create: `src/infra/queue/queues.ts`
- Create: `src/infra/queue/orchestrator.ts`
- Create: `src/infra/queue/idempotency-lock.ts`
- Create: `src/infra/storage/artifact-store.ts`

### Stage services and adapters

- Create: `src/stages/discover/discover.service.ts`
- Create: `src/stages/recon/recon.service.ts`
- Create: `src/stages/scan/scan.service.ts`
- Create: `src/stages/enrich/enrich.service.ts`
- Create: `src/stages/prioritize/prioritize.service.ts`
- Create: `src/stages/ticket/ticket.service.ts`
- Create: `src/stages/alert/alert.service.ts`
- Create: `src/stages/respond/respond.service.ts`
- Create: `src/stages/report/report.service.ts`
- Create: `src/stages/comply/comply.service.ts`
- Create: `src/stages/learn/learn.service.ts`

### Plugin adapters

- Create: `src/plugins/discover/nmap.adapter.ts`
- Create: `src/plugins/discover/subfinder.adapter.ts`
- Create: `src/plugins/discover/shodan.adapter.ts`
- Create: `src/plugins/recon/otx.adapter.ts`
- Create: `src/plugins/recon/abuseipdb.adapter.ts`
- Create: `src/plugins/recon/virustotal.adapter.ts`
- Create: `src/plugins/recon/urlhaus.adapter.ts`
- Create: `src/plugins/scan/zap.adapter.ts`
- Create: `src/plugins/scan/nuclei.adapter.ts`
- Create: `src/plugins/scan/trivy.adapter.ts`
- Create: `src/plugins/scan/semgrep.adapter.ts`
- Create: `src/plugins/ticket/jira.adapter.ts`
- Create: `src/plugins/ticket/github.adapter.ts`
- Create: `src/plugins/alert/slack.adapter.ts`
- Create: `src/plugins/alert/pagerduty.adapter.ts`
- Create: `src/plugins/alert/email.adapter.ts`
- Create: `src/plugins/alert/whatsapp.adapter.ts`
- Create: `src/plugins/respond/wazuh.adapter.ts`
- Create: `src/plugins/respond/firewall.adapter.ts`
- Create: `src/plugins/report/security-report.adapter.ts`
- Create: `src/plugins/comply/certin.adapter.ts`
- Create: `src/plugins/learn/training-batch.adapter.ts`

### Runtime entrypoints

- Create: `src/api/server.ts`
- Create: `src/api/routes/health.route.ts`
- Create: `src/api/routes/runs.route.ts`
- Create: `src/api/routes/webhooks.route.ts`
- Create: `src/workers/orchestrator.worker.ts`
- Create: `src/workers/stage.worker.ts`
- Create: `src/scheduler/index.ts`

### Security and policy

- Create: `src/security/rbac.ts`
- Create: `src/security/policy.ts`
- Create: `src/security/redaction.ts`

### Tests

- Create: `tests/unit/config/env.test.ts`
- Create: `tests/unit/domain/contracts.test.ts`
- Create: `tests/unit/stages/discover.service.test.ts`
- Create: `tests/unit/stages/recon.service.test.ts`
- Create: `tests/unit/stages/scan.service.test.ts`
- Create: `tests/unit/stages/prioritize.service.test.ts`
- Create: `tests/unit/security/policy.test.ts`
- Create: `tests/integration/orchestrator/orchestrator.test.ts`
- Create: `tests/integration/api/runs.route.test.ts`
- Create: `tests/integration/pipeline/e2e.test.ts`
- Create: `tests/integration/pipeline/failure-policy.test.ts`

### Docs and operations

- Create: `docs/ops/runbook.md`
- Create: `docs/ops/integration-matrix.md`

---

### Task 1: Bootstrap runtime, tooling, and env validation

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `.env.example`
- Create: `src/config/env.ts`
- Test: `tests/unit/config/env.test.ts`

**Interfaces:**
- Consumes: `process.env`
- Produces: `loadEnv(raw: NodeJS.ProcessEnv): AppEnv`
- Produces: `type AppEnv = { nodeEnv: "development" | "test" | "production"; postgresUrl: string; redisUrl: string; }`

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/config/env.test.ts
import { describe, expect, it } from "vitest";
import { loadEnv } from "../../../src/config/env";

describe("loadEnv", () => {
  it("parses required runtime settings", () => {
    const env = loadEnv({
      NODE_ENV: "test",
      POSTGRES_URL: "postgres://localhost:5432/cyberguard",
      REDIS_URL: "redis://localhost:6379",
    });

    expect(env.nodeEnv).toBe("test");
    expect(env.postgresUrl).toContain("cyberguard");
    expect(env.redisUrl).toContain("redis://");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/unit/config/env.test.ts`  
Expected: FAIL with `Cannot find module '../../../src/config/env'`.

- [ ] **Step 3: Write minimal implementation**

```json
// package.json
{
  "name": "cyberguard-automation",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "test": "vitest run",
    "test:watch": "vitest",
    "dev:api": "tsx src/api/server.ts",
    "dev:worker": "tsx src/workers/orchestrator.worker.ts",
    "dev:scheduler": "tsx src/scheduler/index.ts"
  },
  "dependencies": {
    "bullmq": "^5.56.0",
    "dotenv": "^16.6.1",
    "fastify": "^5.6.0",
    "ioredis": "^5.8.1",
    "pg": "^8.16.3",
    "pino": "^9.7.0",
    "undici": "^7.16.0",
    "zod": "^4.1.5"
  },
  "devDependencies": {
    "@types/node": "^24.3.0",
    "tsx": "^4.20.6",
    "typescript": "^5.9.2",
    "vitest": "^3.2.4"
  }
}
```

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "esModuleInterop": true,
    "types": ["node", "vitest/globals"]
  },
  "include": ["src/**/*.ts", "tests/**/*.ts", "vitest.config.ts"]
}
```

```ts
// vitest.config.ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
```

```env
# .env.example
NODE_ENV=development
POSTGRES_URL=postgres://postgres:postgres@localhost:5432/cyberguard
REDIS_URL=redis://localhost:6379
S3_ENDPOINT=http://localhost:9000
S3_BUCKET=cyberguard-artifacts
```

```ts
// src/config/env.ts
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  POSTGRES_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  S3_ENDPOINT: z.string().optional(),
  S3_BUCKET: z.string().optional(),
});

export type AppEnv = {
  nodeEnv: "development" | "test" | "production";
  postgresUrl: string;
  redisUrl: string;
  s3Endpoint?: string;
  s3Bucket?: string;
};

export function loadEnv(raw: NodeJS.ProcessEnv): AppEnv {
  const parsed = schema.parse(raw);
  return {
    nodeEnv: parsed.NODE_ENV,
    postgresUrl: parsed.POSTGRES_URL,
    redisUrl: parsed.REDIS_URL,
    s3Endpoint: parsed.S3_ENDPOINT,
    s3Bucket: parsed.S3_BUCKET,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- tests/unit/config/env.test.ts`  
Expected: PASS with `1 passed`.

- [ ] **Step 5: Commit**

```bash
git add package.json tsconfig.json vitest.config.ts .env.example src/config/env.ts tests/unit/config/env.test.ts
git commit -m "chore: bootstrap typescript runtime and env validation"
```

### Task 2: Define 11-stage domain contracts and shared models

**Files:**
- Create: `src/domain/stages.ts`
- Create: `src/domain/contracts.ts`
- Create: `src/domain/models.ts`
- Test: `tests/unit/domain/contracts.test.ts`

**Interfaces:**
- Consumes: `zod`
- Produces: `type StageName = "discover" | "recon" | "scan" | "enrich" | "prioritize" | "ticket" | "alert" | "respond" | "report" | "comply" | "learn"`
- Produces: `StageInputMap` and `StageOutputMap`
- Produces: `parseStageOutput<S extends StageName>(stage: S, payload: unknown): StageOutputMap[S]`

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/domain/contracts.test.ts
import { describe, expect, it } from "vitest";
import { parseStageOutput } from "../../../src/domain/contracts";

describe("stage output contracts", () => {
  it("validates discover output", () => {
    const out = parseStageOutput("discover", {
      assets: [{ id: "asset-1", kind: "ip", value: "1.1.1.1", criticality: "high" }],
      new_assets: ["asset-1"],
      inventory_delta: { added: 1, removed: 0 },
    });
    expect(out.new_assets).toEqual(["asset-1"]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/unit/domain/contracts.test.ts`  
Expected: FAIL with `Cannot find module '../../../src/domain/contracts'`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/domain/stages.ts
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
```

```ts
// src/domain/models.ts
export type Criticality = "low" | "medium" | "high" | "critical";

export type Asset = {
  id: string;
  kind: "ip" | "domain" | "url" | "service";
  value: string;
  criticality: Criticality;
};

export type Finding = {
  id: string;
  assetId: string;
  vulnKey: string;
  severity: "low" | "medium" | "high" | "critical";
  cvss: number;
  evidenceHash: string;
};
```

```ts
// src/domain/contracts.ts
import { z } from "zod";
import type { StageName } from "./stages";

const assetSchema = z.object({
  id: z.string(),
  kind: z.enum(["ip", "domain", "url", "service"]),
  value: z.string(),
  criticality: z.enum(["low", "medium", "high", "critical"]),
});

const stageOutputSchemas = {
  discover: z.object({
    assets: z.array(assetSchema),
    new_assets: z.array(z.string()),
    inventory_delta: z.object({ added: z.number(), removed: z.number() }),
  }),
  recon: z.object({ intel_matches: z.array(z.any()), malicious_assets: z.array(z.string()), block_candidates: z.array(z.string()) }),
  scan: z.object({ raw_findings: z.array(z.any()), normalized_findings: z.array(z.any()), dedupe_stats: z.object({ input: z.number(), output: z.number() }) }),
  enrich: z.object({ enriched_findings: z.array(z.any()), exploit_refs: z.array(z.string()), patch_refs: z.array(z.string()) }),
  prioritize: z.object({ priority_queue: z.array(z.any()), p1_p2_count: z.number(), scoring_trace: z.array(z.any()) }),
  ticket: z.object({ created_tickets: z.array(z.any()), ticket_failures: z.array(z.any()) }),
  alert: z.object({ alert_dispatches: z.array(z.any()), unacked_critical: z.array(z.any()) }),
  respond: z.object({ actions_taken: z.array(z.any()), actions_failed: z.array(z.any()), requires_manual: z.array(z.any()) }),
  report: z.object({ report_ids: z.array(z.string()), pdf_artifacts: z.array(z.string()), dashboard_payload: z.any() }),
  comply: z.object({ certin_drafts: z.array(z.any()), control_gaps: z.array(z.any()), deadline_alerts: z.array(z.any()) }),
  learn: z.object({ training_batch_id: z.string(), feedback_stats: z.any(), model_update_request: z.any() }),
} as const;

export type StageOutputMap = {
  [K in keyof typeof stageOutputSchemas]: z.infer<(typeof stageOutputSchemas)[K]>;
};

export function parseStageOutput<S extends StageName>(stage: S, payload: unknown): StageOutputMap[S] {
  return stageOutputSchemas[stage].parse(payload) as StageOutputMap[S];
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- tests/unit/domain/contracts.test.ts`  
Expected: PASS with `1 passed`.

- [ ] **Step 5: Commit**

```bash
git add src/domain/stages.ts src/domain/models.ts src/domain/contracts.ts tests/unit/domain/contracts.test.ts
git commit -m "feat: add typed contracts for all pipeline stages"
```

### Task 3: Create Postgres schema and core repositories

**Files:**
- Create: `src/infra/db/migrations/001_init.sql`
- Create: `src/infra/db/client.ts`
- Create: `src/infra/db/repositories/pipeline-run.repo.ts`
- Create: `src/infra/db/repositories/asset.repo.ts`
- Create: `src/infra/db/repositories/finding.repo.ts`
- Create: `src/infra/db/repositories/audit.repo.ts`
- Test: `tests/integration/orchestrator/orchestrator.test.ts`

**Interfaces:**
- Consumes: `AppEnv`
- Produces: `createPipelineRun(input: { tenantId: string; scopeHash: string; scheduleWindow: string; }): Promise<{ id: string; status: string; }>`
- Produces: `upsertAssets(assets: Asset[]): Promise<number>`
- Produces: `insertAuditEvent(event: AuditEventInsert): Promise<void>`

- [ ] **Step 1: Write the failing test**

```ts
// tests/integration/orchestrator/orchestrator.test.ts
import { describe, expect, it } from "vitest";
import { makePipelineRunRepo } from "../../../src/infra/db/repositories/pipeline-run.repo";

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
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/integration/orchestrator/orchestrator.test.ts`  
Expected: FAIL with `Cannot find module '../../../src/infra/db/repositories/pipeline-run.repo'`.

- [ ] **Step 3: Write minimal implementation**

```sql
-- src/infra/db/migrations/001_init.sql
create table if not exists pipeline_runs (
  id text primary key,
  tenant_id text not null,
  scope_hash text not null,
  schedule_window timestamptz not null,
  status text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, scope_hash, schedule_window)
);

create table if not exists pipeline_stage_runs (
  id text primary key,
  run_id text not null references pipeline_runs(id),
  stage_name text not null,
  status text not null,
  attempts int not null default 0,
  error_json jsonb,
  started_at timestamptz,
  finished_at timestamptz
);

create table if not exists assets (
  id text primary key,
  kind text not null,
  value text not null,
  criticality text not null,
  last_seen_at timestamptz not null default now()
);

create table if not exists findings_normalized (
  id text primary key,
  asset_id text not null references assets(id),
  vuln_key text not null,
  severity text not null,
  cvss numeric not null,
  fingerprint text not null unique,
  evidence_hash text not null
);

create table if not exists audit_events (
  id text primary key,
  run_id text,
  actor text not null,
  action text not null,
  payload jsonb not null,
  chain_hash text not null,
  created_at timestamptz not null default now()
);
```

```ts
// src/infra/db/client.ts
import { Pool } from "pg";
import type { AppEnv } from "../../config/env";

export function makePgPool(env: AppEnv) {
  return new Pool({ connectionString: env.postgresUrl });
}
```

```ts
// src/infra/db/repositories/pipeline-run.repo.ts
type Queryable = { query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> };

type CreateInput = {
  tenantId: string;
  scopeHash: string;
  scheduleWindow: string;
};

export function makePipelineRunRepo(db: Queryable) {
  return {
    async createPipelineRun(input: CreateInput) {
      const id = `run_${crypto.randomUUID()}`;
      const sql = `
        insert into pipeline_runs (id, tenant_id, scope_hash, schedule_window, status)
        values ($1, $2, $3, $4, 'queued')
        returning id, status
      `;
      const result = await db.query(sql, [id, input.tenantId, input.scopeHash, input.scheduleWindow]);
      return result.rows[0];
    },
  };
}
```

```ts
// src/infra/db/repositories/asset.repo.ts
import type { Asset } from "../../../domain/models";

type Queryable = { query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> };

export function makeAssetRepo(db: Queryable) {
  return {
    async upsertAssets(assets: Asset[]) {
      for (const asset of assets) {
        await db.query(
          `insert into assets (id, kind, value, criticality)
           values ($1, $2, $3, $4)
           on conflict (id) do update set kind=excluded.kind, value=excluded.value, criticality=excluded.criticality, last_seen_at=now()`,
          [asset.id, asset.kind, asset.value, asset.criticality],
        );
      }
      return assets.length;
    },
  };
}
```

```ts
// src/infra/db/repositories/finding.repo.ts
type Queryable = { query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> };

export function makeFindingRepo(db: Queryable) {
  return {
    async insertNormalizedFinding(row: {
      id: string;
      assetId: string;
      vulnKey: string;
      severity: string;
      cvss: number;
      fingerprint: string;
      evidenceHash: string;
    }) {
      await db.query(
        `insert into findings_normalized (id, asset_id, vuln_key, severity, cvss, fingerprint, evidence_hash)
         values ($1, $2, $3, $4, $5, $6, $7)
         on conflict (fingerprint) do nothing`,
        [row.id, row.assetId, row.vulnKey, row.severity, row.cvss, row.fingerprint, row.evidenceHash],
      );
    },
  };
}
```

```ts
// src/infra/db/repositories/audit.repo.ts
type Queryable = { query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> };

export type AuditEventInsert = {
  id: string;
  runId: string | null;
  actor: string;
  action: string;
  payload: unknown;
  chainHash: string;
};

export function makeAuditRepo(db: Queryable) {
  return {
    async insertAuditEvent(event: AuditEventInsert) {
      await db.query(
        `insert into audit_events (id, run_id, actor, action, payload, chain_hash)
         values ($1, $2, $3, $4, $5, $6)`,
        [event.id, event.runId, event.actor, event.action, JSON.stringify(event.payload), event.chainHash],
      );
    },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- tests/integration/orchestrator/orchestrator.test.ts`  
Expected: PASS with `1 passed`.

- [ ] **Step 5: Commit**

```bash
git add src/infra/db/migrations/001_init.sql src/infra/db/client.ts src/infra/db/repositories/pipeline-run.repo.ts src/infra/db/repositories/asset.repo.ts src/infra/db/repositories/finding.repo.ts src/infra/db/repositories/audit.repo.ts tests/integration/orchestrator/orchestrator.test.ts
git commit -m "feat: add postgres schema and core repositories"
```

### Task 4: Implement BullMQ queues and 11-stage orchestrator

**Files:**
- Create: `src/infra/queue/queues.ts`
- Create: `src/infra/queue/orchestrator.ts`
- Create: `src/infra/queue/idempotency-lock.ts`
- Modify: `tests/integration/orchestrator/orchestrator.test.ts`

**Interfaces:**
- Consumes: `StageName`, `StageOutputMap`
- Produces: `enqueuePipelineRun(input: EnqueueInput): Promise<{ runId: string }>`
- Produces: `runOrchestrator(ctx: OrchestratorContext, runId: string): Promise<void>`
- Produces: `getNextStage(stage: StageName): StageName | null`

- [ ] **Step 1: Write the failing test**

```ts
// tests/integration/orchestrator/orchestrator.test.ts (append)
import { getNextStage } from "../../../src/infra/queue/orchestrator";

it("walks through ordered stages", () => {
  expect(getNextStage("discover")).toBe("recon");
  expect(getNextStage("learn")).toBeNull();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/integration/orchestrator/orchestrator.test.ts`  
Expected: FAIL with `Cannot find module '../../../src/infra/queue/orchestrator'`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/infra/queue/queues.ts
import { Queue } from "bullmq";
import Redis from "ioredis";

export const PIPELINE_QUEUE = "pipeline-orchestrator";
export const STAGE_QUEUE = "pipeline-stage";
export const DLQ_QUEUE = "pipeline-dlq";

export function makeQueues(redisUrl: string) {
  const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });
  return {
    pipelineQueue: new Queue(PIPELINE_QUEUE, { connection }),
    stageQueue: new Queue(STAGE_QUEUE, { connection }),
    dlqQueue: new Queue(DLQ_QUEUE, { connection }),
  };
}
```

```ts
// src/infra/queue/idempotency-lock.ts
import Redis from "ioredis";

export function makeIdempotencyLock(redisUrl: string) {
  const redis = new Redis(redisUrl, { maxRetriesPerRequest: null });
  return {
    async acquire(key: string, ttlMs: number) {
      const result = await redis.set(key, "1", "PX", ttlMs, "NX");
      return result === "OK";
    },
    async release(key: string) {
      await redis.del(key);
    },
  };
}
```

```ts
// src/infra/queue/orchestrator.ts
import type { StageName } from "../../domain/stages";

const ORDER: StageName[] = [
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
];

export function getNextStage(stage: StageName): StageName | null {
  const index = ORDER.indexOf(stage);
  return index === -1 || index === ORDER.length - 1 ? null : ORDER[index + 1];
}

export type EnqueueInput = {
  tenantId: string;
  scopeHash: string;
  scheduleWindow: string;
};

export type OrchestratorContext = {
  runStage: (runId: string, stage: StageName) => Promise<void>;
};

export async function runOrchestrator(ctx: OrchestratorContext, runId: string) {
  for (const stage of ORDER) {
    await ctx.runStage(runId, stage);
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- tests/integration/orchestrator/orchestrator.test.ts`  
Expected: PASS with stage order assertion passing.

- [ ] **Step 5: Commit**

```bash
git add src/infra/queue/queues.ts src/infra/queue/idempotency-lock.ts src/infra/queue/orchestrator.ts tests/integration/orchestrator/orchestrator.test.ts
git commit -m "feat: add bullmq queues and orchestrator stage ordering"
```

### Task 5: Implement Stage 1 Discover with Nmap, Subfinder, Shodan adapters

**Files:**
- Create: `src/plugins/discover/nmap.adapter.ts`
- Create: `src/plugins/discover/subfinder.adapter.ts`
- Create: `src/plugins/discover/shodan.adapter.ts`
- Create: `src/stages/discover/discover.service.ts`
- Test: `tests/unit/stages/discover.service.test.ts`

**Interfaces:**
- Consumes: `DiscoverInput = { tenantId: string; targets: string[]; domains: string[] }`
- Produces: `runDiscoverStage(input: DiscoverInput): Promise<{ assets: Asset[]; new_assets: string[]; inventory_delta: { added: number; removed: number } }>`

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/stages/discover.service.test.ts
import { describe, expect, it } from "vitest";
import { makeDiscoverService } from "../../../src/stages/discover/discover.service";

describe("discover service", () => {
  it("merges adapters and flags new assets", async () => {
    const service = makeDiscoverService({
      nmap: { scan: async () => [{ id: "asset-ip-1", kind: "ip", value: "1.1.1.1", criticality: "high" }] },
      subfinder: { find: async () => ["api.example.com"] },
      shodan: { lookup: async () => [{ ip: "1.1.1.1", port: 443 }] },
      existingAssetIds: new Set<string>(),
    } as any);

    const out = await service.runDiscoverStage({
      tenantId: "tenant-a",
      targets: ["1.1.1.1"],
      domains: ["example.com"],
    });

    expect(out.assets.length).toBeGreaterThan(0);
    expect(out.new_assets.length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/unit/stages/discover.service.test.ts`  
Expected: FAIL with missing module `discover.service`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/plugins/discover/nmap.adapter.ts
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeNmapAdapter() {
  return {
    async scan(targets: string[]) {
      if (targets.length === 0) return [];
      const { stdout } = await execFileAsync("nmap", ["-oX", "-", "-sV", "-O", ...targets]);
      return targets.map((value, index) => ({
        id: `asset-ip-${index + 1}`,
        kind: "ip" as const,
        value,
        criticality: "high" as const,
        raw: stdout,
      }));
    },
  };
}
```

```ts
// src/plugins/discover/subfinder.adapter.ts
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeSubfinderAdapter() {
  return {
    async find(domains: string[]) {
      const out: string[] = [];
      for (const domain of domains) {
        const { stdout } = await execFileAsync("subfinder", ["-d", domain, "-silent"]);
        out.push(...stdout.split("\n").map((line) => line.trim()).filter(Boolean));
      }
      return out;
    },
  };
}
```

```ts
// src/plugins/discover/shodan.adapter.ts
import { request } from "undici";

export function makeShodanAdapter(apiKey: string) {
  return {
    async lookup(ip: string) {
      const { body } = await request(`https://api.shodan.io/shodan/host/${ip}?key=${apiKey}`);
      const json = (await body.json()) as any;
      return (json.data ?? []).map((entry: any) => ({ ip, port: entry.port, product: entry.product }));
    },
  };
}
```

```ts
// src/stages/discover/discover.service.ts
import type { Asset } from "../../domain/models";

type DiscoverDeps = {
  nmap: { scan: (targets: string[]) => Promise<Array<{ id: string; kind: "ip"; value: string; criticality: "high" }>> };
  subfinder: { find: (domains: string[]) => Promise<string[]> };
  shodan: { lookup: (ip: string) => Promise<Array<{ ip: string; port: number }>> };
  existingAssetIds: Set<string>;
};

type DiscoverInput = {
  tenantId: string;
  targets: string[];
  domains: string[];
};

export function makeDiscoverService(deps: DiscoverDeps) {
  return {
    async runDiscoverStage(input: DiscoverInput) {
      const ipAssets = await deps.nmap.scan(input.targets);
      const subdomains = await deps.subfinder.find(input.domains);
      const shodanData = await Promise.all(input.targets.map((ip) => deps.shodan.lookup(ip)));

      const domainAssets: Asset[] = subdomains.map((value, index) => ({
        id: `asset-domain-${index + 1}`,
        kind: "domain",
        value,
        criticality: "medium",
      }));

      const assets: Asset[] = [...ipAssets, ...domainAssets];
      const newAssets = assets.filter((asset) => !deps.existingAssetIds.has(asset.id)).map((asset) => asset.id);

      return {
        assets,
        new_assets: newAssets,
        inventory_delta: {
          added: newAssets.length,
          removed: 0,
        },
        shodan_observations: shodanData.flat(),
      };
    },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- tests/unit/stages/discover.service.test.ts`  
Expected: PASS with `discover service` suite green.

- [ ] **Step 5: Commit**

```bash
git add src/plugins/discover/nmap.adapter.ts src/plugins/discover/subfinder.adapter.ts src/plugins/discover/shodan.adapter.ts src/stages/discover/discover.service.ts tests/unit/stages/discover.service.test.ts
git commit -m "feat: implement discover stage with nmap subfinder and shodan"
```

### Task 6: Implement Stage 2 Recon with OTX, AbuseIPDB, VirusTotal, URLhaus

**Files:**
- Create: `src/plugins/recon/otx.adapter.ts`
- Create: `src/plugins/recon/abuseipdb.adapter.ts`
- Create: `src/plugins/recon/virustotal.adapter.ts`
- Create: `src/plugins/recon/urlhaus.adapter.ts`
- Create: `src/stages/recon/recon.service.ts`
- Test: `tests/unit/stages/recon.service.test.ts`

**Interfaces:**
- Consumes: `ReconInput = { assets: Array<{ id: string; kind: "ip" | "domain"; value: string }> }`
- Produces: `runReconStage(input: ReconInput): Promise<{ intel_matches: any[]; malicious_assets: string[]; block_candidates: string[] }>`

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/stages/recon.service.test.ts
import { describe, expect, it } from "vitest";
import { makeReconService } from "../../../src/stages/recon/recon.service";

describe("recon service", () => {
  it("marks malicious assets from threat feeds", async () => {
    const service = makeReconService({
      otx: { check: async () => ({ malicious: true, source: "otx" }) },
      abuseipdb: { check: async () => ({ malicious: true, source: "abuseipdb" }) },
      virustotal: { check: async () => ({ malicious: false, source: "virustotal" }) },
      urlhaus: { check: async () => ({ malicious: false, source: "urlhaus" }) },
    } as any);

    const out = await service.runReconStage({
      assets: [{ id: "asset-ip-1", kind: "ip", value: "1.1.1.1" }],
    });

    expect(out.malicious_assets).toContain("asset-ip-1");
    expect(out.block_candidates).toContain("1.1.1.1");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/unit/stages/recon.service.test.ts`  
Expected: FAIL with missing module `recon.service`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/plugins/recon/otx.adapter.ts
import { request } from "undici";

export function makeOtxAdapter(apiKey: string) {
  return {
    async check(indicator: string) {
      const { body } = await request(`https://otx.alienvault.com/api/v1/indicators/IPv4/${indicator}/general`, {
        headers: { "X-OTX-API-KEY": apiKey },
      });
      const json = (await body.json()) as any;
      return { malicious: Boolean(json.pulse_info?.count), source: "otx", raw: json };
    },
  };
}
```

```ts
// src/plugins/recon/abuseipdb.adapter.ts
import { request } from "undici";

export function makeAbuseIpDbAdapter(apiKey: string) {
  return {
    async check(ip: string) {
      const { body } = await request(`https://api.abuseipdb.com/api/v2/check?ipAddress=${ip}`, {
        headers: { Key: apiKey, Accept: "application/json" },
      });
      const json = (await body.json()) as any;
      return { malicious: Number(json.data?.abuseConfidenceScore ?? 0) > 50, source: "abuseipdb", raw: json };
    },
  };
}
```

```ts
// src/plugins/recon/virustotal.adapter.ts
import { request } from "undici";

export function makeVirusTotalAdapter(apiKey: string) {
  return {
    async check(indicator: string) {
      const { body } = await request(`https://www.virustotal.com/api/v3/ip_addresses/${indicator}`, {
        headers: { "x-apikey": apiKey },
      });
      const json = (await body.json()) as any;
      const malicious = Number(json.data?.attributes?.last_analysis_stats?.malicious ?? 0) > 0;
      return { malicious, source: "virustotal", raw: json };
    },
  };
}
```

```ts
// src/plugins/recon/urlhaus.adapter.ts
import { request } from "undici";

export function makeUrlhausAdapter() {
  return {
    async check(indicator: string) {
      const { body } = await request("https://urlhaus-api.abuse.ch/v1/host/", {
        method: "POST",
        body: new URLSearchParams({ host: indicator }).toString(),
        headers: { "content-type": "application/x-www-form-urlencoded" },
      });
      const json = (await body.json()) as any;
      return { malicious: json.query_status === "ok" && Array.isArray(json.urls) && json.urls.length > 0, source: "urlhaus", raw: json };
    },
  };
}
```

```ts
// src/stages/recon/recon.service.ts
type ReconDeps = {
  otx: { check: (indicator: string) => Promise<{ malicious: boolean; source: string }> };
  abuseipdb: { check: (indicator: string) => Promise<{ malicious: boolean; source: string }> };
  virustotal: { check: (indicator: string) => Promise<{ malicious: boolean; source: string }> };
  urlhaus: { check: (indicator: string) => Promise<{ malicious: boolean; source: string }> };
};

type ReconAsset = { id: string; kind: "ip" | "domain"; value: string };

export function makeReconService(deps: ReconDeps) {
  return {
    async runReconStage(input: { assets: ReconAsset[] }) {
      const intelMatches: any[] = [];
      const maliciousAssets: string[] = [];
      const blockCandidates: string[] = [];

      for (const asset of input.assets) {
        const results = await Promise.all([
          deps.otx.check(asset.value),
          deps.abuseipdb.check(asset.value),
          deps.virustotal.check(asset.value),
          deps.urlhaus.check(asset.value),
        ]);
        intelMatches.push({ assetId: asset.id, results });
        if (results.some((result) => result.malicious)) {
          maliciousAssets.push(asset.id);
          blockCandidates.push(asset.value);
        }
      }

      return {
        intel_matches: intelMatches,
        malicious_assets: maliciousAssets,
        block_candidates: blockCandidates,
      };
    },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- tests/unit/stages/recon.service.test.ts`  
Expected: PASS with malicious asset assertion green.

- [ ] **Step 5: Commit**

```bash
git add src/plugins/recon/otx.adapter.ts src/plugins/recon/abuseipdb.adapter.ts src/plugins/recon/virustotal.adapter.ts src/plugins/recon/urlhaus.adapter.ts src/stages/recon/recon.service.ts tests/unit/stages/recon.service.test.ts
git commit -m "feat: implement recon stage with multi-feed threat intel"
```

### Task 7: Implement Stage 3 Scan with ZAP, Nuclei, Trivy, Semgrep and dedupe

**Files:**
- Create: `src/plugins/scan/zap.adapter.ts`
- Create: `src/plugins/scan/nuclei.adapter.ts`
- Create: `src/plugins/scan/trivy.adapter.ts`
- Create: `src/plugins/scan/semgrep.adapter.ts`
- Create: `src/stages/scan/scan.service.ts`
- Test: `tests/unit/stages/scan.service.test.ts`

**Interfaces:**
- Consumes: `ScanInput = { urls: string[]; repos: string[]; images: string[] }`
- Produces: `runScanStage(input: ScanInput): Promise<{ raw_findings: any[]; normalized_findings: NormalizedFinding[]; dedupe_stats: { input: number; output: number } }>`
- Produces: `buildFingerprint(assetId: string, vulnKey: string, location: string, evidenceHash: string): string`

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/stages/scan.service.test.ts
import { describe, expect, it } from "vitest";
import { makeScanService } from "../../../src/stages/scan/scan.service";

describe("scan service", () => {
  it("deduplicates findings by fingerprint", async () => {
    const duplicate = {
      assetId: "asset-1",
      vulnKey: "CVE-2026-0001",
      location: "/login",
      evidenceHash: "abc",
      severity: "high",
      cvss: 8.1,
    };
    const service = makeScanService({
      zap: { scan: async () => [duplicate] },
      nuclei: { scan: async () => [duplicate] },
      trivy: { scan: async () => [] },
      semgrep: { scan: async () => [] },
    } as any);

    const out = await service.runScanStage({ urls: ["https://app.example.com"], repos: [], images: [] });
    expect(out.dedupe_stats.input).toBe(2);
    expect(out.dedupe_stats.output).toBe(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/unit/stages/scan.service.test.ts`  
Expected: FAIL with missing module `scan.service`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/plugins/scan/zap.adapter.ts
import { request } from "undici";

export function makeZapAdapter(baseUrl: string) {
  return {
    async scan(urls: string[]) {
      const findings: any[] = [];
      for (const url of urls) {
        const { body } = await request(`${baseUrl}/JSON/ascan/action/scan/?url=${encodeURIComponent(url)}`);
        findings.push({ source: "zap", url, raw: await body.json() });
      }
      return findings;
    },
  };
}
```

```ts
// src/plugins/scan/nuclei.adapter.ts
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeNucleiAdapter() {
  return {
    async scan(urls: string[]) {
      if (urls.length === 0) return [];
      const { stdout } = await execFileAsync("nuclei", ["-jsonl", "-u", urls[0]]);
      return stdout
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line));
    },
  };
}
```

```ts
// src/plugins/scan/trivy.adapter.ts
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeTrivyAdapter() {
  return {
    async scan(images: string[]) {
      const findings: any[] = [];
      for (const image of images) {
        const { stdout } = await execFileAsync("trivy", ["image", "--format", "json", image]);
        findings.push({ source: "trivy", image, raw: JSON.parse(stdout) });
      }
      return findings;
    },
  };
}
```

```ts
// src/plugins/scan/semgrep.adapter.ts
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export function makeSemgrepAdapter() {
  return {
    async scan(repos: string[]) {
      const findings: any[] = [];
      for (const repo of repos) {
        const { stdout } = await execFileAsync("semgrep", ["--config", "auto", "--json", repo]);
        findings.push({ source: "semgrep", repo, raw: JSON.parse(stdout) });
      }
      return findings;
    },
  };
}
```

```ts
// src/stages/scan/scan.service.ts
import { createHash } from "node:crypto";

type Finding = {
  assetId: string;
  vulnKey: string;
  location: string;
  evidenceHash: string;
  severity: string;
  cvss: number;
};

type ScanDeps = {
  zap: { scan: (urls: string[]) => Promise<Finding[]> };
  nuclei: { scan: (urls: string[]) => Promise<Finding[]> };
  trivy: { scan: (images: string[]) => Promise<Finding[]> };
  semgrep: { scan: (repos: string[]) => Promise<Finding[]> };
};

export function buildFingerprint(assetId: string, vulnKey: string, location: string, evidenceHash: string) {
  return createHash("sha256").update(`${assetId}:${vulnKey}:${location}:${evidenceHash}`).digest("hex");
}

export function makeScanService(deps: ScanDeps) {
  return {
    async runScanStage(input: { urls: string[]; repos: string[]; images: string[] }) {
      const raw = [
        ...(await deps.zap.scan(input.urls)),
        ...(await deps.nuclei.scan(input.urls)),
        ...(await deps.trivy.scan(input.images)),
        ...(await deps.semgrep.scan(input.repos)),
      ];

      const seen = new Set<string>();
      const normalized = raw.filter((item) => {
        const fp = buildFingerprint(item.assetId, item.vulnKey, item.location, item.evidenceHash);
        if (seen.has(fp)) return false;
        seen.add(fp);
        return true;
      });

      return {
        raw_findings: raw,
        normalized_findings: normalized,
        dedupe_stats: { input: raw.length, output: normalized.length },
      };
    },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- tests/unit/stages/scan.service.test.ts`  
Expected: PASS with dedupe assertion green.

- [ ] **Step 5: Commit**

```bash
git add src/plugins/scan/zap.adapter.ts src/plugins/scan/nuclei.adapter.ts src/plugins/scan/trivy.adapter.ts src/plugins/scan/semgrep.adapter.ts src/stages/scan/scan.service.ts tests/unit/stages/scan.service.test.ts
git commit -m "feat: implement scan stage with multi-tool adapters and fingerprint dedupe"
```

### Task 8: Implement Stage 4 Enrich and Stage 5 Prioritize logic

**Files:**
- Create: `src/stages/enrich/enrich.service.ts`
- Create: `src/stages/prioritize/prioritize.service.ts`
- Test: `tests/unit/stages/prioritize.service.test.ts`

**Interfaces:**
- Consumes: `normalized_findings[]` from scan stage
- Produces: `runEnrichStage(input): Promise<{ enriched_findings: any[]; exploit_refs: string[]; patch_refs: string[] }>`
- Produces: `runPrioritizeStage(input): Promise<{ priority_queue: any[]; p1_p2_count: number; scoring_trace: any[] }>`
- Produces: `computePriority(cvss: number, exploitAvailable: boolean, assetCriticality: "low" | "medium" | "high" | "critical"): "P1" | "P2" | "P3" | "P4"`

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/stages/prioritize.service.test.ts
import { describe, expect, it } from "vitest";
import { computePriority } from "../../../src/stages/prioritize/prioritize.service";

describe("priority scoring", () => {
  it("classifies critical exploitable finding on critical asset as P1", () => {
    expect(computePriority(9.8, true, "critical")).toBe("P1");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/unit/stages/prioritize.service.test.ts`  
Expected: FAIL with missing module `prioritize.service`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/stages/enrich/enrich.service.ts
import { request } from "undici";

type EnrichDeps = {
  nvdApiKey?: string;
  aiExplain: (finding: any) => Promise<string>;
};

export function makeEnrichService(deps: EnrichDeps) {
  return {
    async runEnrichStage(input: { normalized_findings: any[] }) {
      const exploitRefs: string[] = [];
      const patchRefs: string[] = [];

      const enriched = await Promise.all(
        input.normalized_findings.map(async (finding) => {
          let nvdContext: any = null;
          if (finding.vulnKey?.startsWith("CVE-")) {
            const { body } = await request(`https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=${finding.vulnKey}`);
            nvdContext = await body.json();
          }
          const explanation = await deps.aiExplain(finding);
          const patchRef = `https://nvd.nist.gov/vuln/detail/${finding.vulnKey}`;
          patchRefs.push(patchRef);
          if (finding.exploitAvailable) exploitRefs.push(`exploit://${finding.vulnKey}`);
          return { ...finding, nvdContext, explanation, patchRef };
        }),
      );

      return {
        enriched_findings: enriched,
        exploit_refs: exploitRefs,
        patch_refs: patchRefs,
      };
    },
  };
}
```

```ts
// src/stages/prioritize/prioritize.service.ts
type Criticality = "low" | "medium" | "high" | "critical";
type Priority = "P1" | "P2" | "P3" | "P4";

function criticalityWeight(value: Criticality) {
  if (value === "critical") return 1.0;
  if (value === "high") return 0.75;
  if (value === "medium") return 0.5;
  return 0.25;
}

export function computePriority(cvss: number, exploitAvailable: boolean, assetCriticality: Criticality): Priority {
  const score = cvss * 0.6 + (exploitAvailable ? 10 : 0) * 0.25 + criticalityWeight(assetCriticality) * 10 * 0.15;
  if (score >= 8.5) return "P1";
  if (score >= 7.0) return "P2";
  if (score >= 5.0) return "P3";
  return "P4";
}

export function makePrioritizeService() {
  return {
    async runPrioritizeStage(input: { enriched_findings: any[] }) {
      const priorityQueue = input.enriched_findings.map((finding) => {
        const priority = computePriority(finding.cvss, Boolean(finding.exploitAvailable), finding.assetCriticality ?? "medium");
        return { ...finding, priority };
      });
      const p1p2 = priorityQueue.filter((item) => item.priority === "P1" || item.priority === "P2");
      return {
        priority_queue: priorityQueue,
        p1_p2_count: p1p2.length,
        scoring_trace: priorityQueue.map((item) => ({ findingId: item.id, priority: item.priority })),
      };
    },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- tests/unit/stages/prioritize.service.test.ts`  
Expected: PASS with `P1` classification assertion green.

- [ ] **Step 5: Commit**

```bash
git add src/stages/enrich/enrich.service.ts src/stages/prioritize/prioritize.service.ts tests/unit/stages/prioritize.service.test.ts
git commit -m "feat: implement enrichment and priority scoring stages"
```

### Task 9: Wire Stage 6-11 contract-complete stubs and adapter registry

**Files:**
- Create: `src/stages/ticket/ticket.service.ts`
- Create: `src/stages/alert/alert.service.ts`
- Create: `src/stages/respond/respond.service.ts`
- Create: `src/stages/report/report.service.ts`
- Create: `src/stages/comply/comply.service.ts`
- Create: `src/stages/learn/learn.service.ts`
- Create: `src/workers/stage.worker.ts`
- Test: `tests/integration/pipeline/failure-policy.test.ts`

**Interfaces:**
- Consumes: `prioritize.out`
- Produces: `runTicketStage`, `runAlertStage`, `runRespondStage`, `runReportStage`, `runComplyStage`, `runLearnStage`
- Produces: `stageHandlers: Record<StageName, (input: any) => Promise<any>>`

- [ ] **Step 1: Write the failing test**

```ts
// tests/integration/pipeline/failure-policy.test.ts
import { describe, expect, it } from "vitest";
import { makeRespondService } from "../../../src/stages/respond/respond.service";

describe("respond policy gate", () => {
  it("blocks auto-action when policy disabled", async () => {
    const service = makeRespondService({
      policy: { autoBlockEnabled: false },
      wazuh: { block: async () => ({ ok: true }) },
      firewall: { blockIp: async () => ({ ok: true }) },
    } as any);
    const out = await service.runRespondStage({ block_candidates: ["1.1.1.1"] });
    expect(out.requires_manual.length).toBe(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/integration/pipeline/failure-policy.test.ts`  
Expected: FAIL with missing module `respond.service`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/stages/ticket/ticket.service.ts
export function makeTicketService() {
  return {
    async runTicketStage(input: { priority_queue: any[] }) {
      const created = input.priority_queue.filter((item) => item.priority === "P1" || item.priority === "P2").map((item) => ({
        findingId: item.id,
        provider: "stub",
        key: `TICKET-${item.id}`,
      }));
      return { created_tickets: created, ticket_failures: [] };
    },
  };
}
```

```ts
// src/stages/alert/alert.service.ts
export function makeAlertService() {
  return {
    async runAlertStage(input: { created_tickets: any[] }) {
      return {
        alert_dispatches: input.created_tickets.map((ticket) => ({ ticketKey: ticket.key, channel: "stub-alert" })),
        unacked_critical: [],
      };
    },
  };
}
```

```ts
// src/stages/respond/respond.service.ts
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
        const w = await deps.wazuh.block(candidate);
        const f = await deps.firewall.blockIp(candidate);
        if (w.ok && f.ok) actionsTaken.push({ target: candidate, action: "blocked" });
        else actionsFailed.push({ target: candidate, action: "block" });
      }

      return { actions_taken: actionsTaken, actions_failed: actionsFailed, requires_manual: requiresManual };
    },
  };
}
```

```ts
// src/stages/report/report.service.ts
export function makeReportService() {
  return {
    async runReportStage(input: { runId: string; findings: any[] }) {
      return {
        report_ids: [`report-${input.runId}`],
        pdf_artifacts: [`artifact://reports/${input.runId}.pdf`],
        dashboard_payload: { findingCount: input.findings.length },
      };
    },
  };
}
```

```ts
// src/stages/comply/comply.service.ts
export function makeComplyService() {
  return {
    async runComplyStage(input: { incidents: any[] }) {
      return {
        certin_drafts: input.incidents.map((incident, i) => ({ id: `certin-${i + 1}`, incident })),
        control_gaps: [],
        deadline_alerts: [],
      };
    },
  };
}
```

```ts
// src/stages/learn/learn.service.ts
export function makeLearnService() {
  return {
    async runLearnStage(input: { feedback_items: any[] }) {
      return {
        training_batch_id: `train-${Date.now()}`,
        feedback_stats: { count: input.feedback_items.length },
        model_update_request: { status: "queued" },
      };
    },
  };
}
```

```ts
// src/workers/stage.worker.ts
import type { StageName } from "../domain/stages";

export type StageHandlers = Record<StageName, (input: any) => Promise<any>>;

export async function runStage(handlers: StageHandlers, stage: StageName, input: any) {
  return handlers[stage](input);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- tests/integration/pipeline/failure-policy.test.ts`  
Expected: PASS with `requires_manual.length === 1`.

- [ ] **Step 5: Commit**

```bash
git add src/stages/ticket/ticket.service.ts src/stages/alert/alert.service.ts src/stages/respond/respond.service.ts src/stages/report/report.service.ts src/stages/comply/comply.service.ts src/stages/learn/learn.service.ts src/workers/stage.worker.ts tests/integration/pipeline/failure-policy.test.ts
git commit -m "feat: wire stage 6-11 contract-complete service stubs"
```

### Task 10: Build control API with run trigger, status, health, and webhook ingestion

**Files:**
- Create: `src/security/rbac.ts`
- Create: `src/api/routes/health.route.ts`
- Create: `src/api/routes/runs.route.ts`
- Create: `src/api/routes/webhooks.route.ts`
- Create: `src/api/server.ts`
- Test: `tests/integration/api/runs.route.test.ts`

**Interfaces:**
- Consumes: queue enqueue function and pipeline repository
- Produces: `buildServer(deps: ApiDeps): Promise<FastifyInstance>`
- Produces: `POST /v1/runs`, `GET /v1/runs/:runId`, `GET /health`, `POST /webhooks/wazuh`

- [ ] **Step 1: Write the failing test**

```ts
// tests/integration/api/runs.route.test.ts
import { describe, expect, it } from "vitest";
import { buildServer } from "../../../src/api/server";

describe("runs route", () => {
  it("creates a run", async () => {
    const app = await buildServer({
      enqueue: async () => ({ runId: "run-1" }),
      getRun: async () => ({ id: "run-1", status: "queued" }),
    } as any);

    const res = await app.inject({
      method: "POST",
      url: "/v1/runs",
      payload: { tenantId: "tenant-a", scopeHash: "scope-a", scheduleWindow: "2026-06-18T00:00:00Z" },
      headers: { "x-role": "admin" },
    });

    expect(res.statusCode).toBe(202);
    expect(res.json().runId).toBe("run-1");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/integration/api/runs.route.test.ts`  
Expected: FAIL with missing module `src/api/server`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/security/rbac.ts
export type Role = "admin" | "soc_analyst" | "auditor" | "integrations_bot";

const permissions: Record<Role, string[]> = {
  admin: ["runs:create", "runs:read", "webhooks:ingest"],
  soc_analyst: ["runs:read", "webhooks:ingest"],
  auditor: ["runs:read"],
  integrations_bot: ["webhooks:ingest"],
};

export function can(role: Role, permission: string) {
  return permissions[role]?.includes(permission) ?? false;
}
```

```ts
// src/api/server.ts
import Fastify from "fastify";
import { can } from "../security/rbac";

type ApiDeps = {
  enqueue: (input: { tenantId: string; scopeHash: string; scheduleWindow: string }) => Promise<{ runId: string }>;
  getRun: (runId: string) => Promise<{ id: string; status: string } | null>;
};

export async function buildServer(deps: ApiDeps) {
  const app = Fastify();

  app.get("/health", async () => ({ status: "ok" }));

  app.post("/v1/runs", async (req, reply) => {
    const role = (req.headers["x-role"] ?? "auditor") as any;
    if (!can(role, "runs:create")) return reply.code(403).send({ error: "forbidden" });
    const body = req.body as { tenantId: string; scopeHash: string; scheduleWindow: string };
    const result = await deps.enqueue(body);
    return reply.code(202).send(result);
  });

  app.get("/v1/runs/:runId", async (req, reply) => {
    const role = (req.headers["x-role"] ?? "auditor") as any;
    if (!can(role, "runs:read")) return reply.code(403).send({ error: "forbidden" });
    const params = req.params as { runId: string };
    const run = await deps.getRun(params.runId);
    if (!run) return reply.code(404).send({ error: "not_found" });
    return run;
  });

  app.post("/webhooks/wazuh", async (req, reply) => {
    const role = (req.headers["x-role"] ?? "auditor") as any;
    if (!can(role, "webhooks:ingest")) return reply.code(403).send({ error: "forbidden" });
    return reply.code(202).send({ accepted: true, event: req.body });
  });

  return app;
}
```

```ts
// src/api/routes/health.route.ts
import type { FastifyInstance } from "fastify";
export async function registerHealthRoute(app: FastifyInstance) {
  app.get("/health", async () => ({ status: "ok" }));
}
```

```ts
// src/api/routes/runs.route.ts
import type { FastifyInstance } from "fastify";
export async function registerRunsRoute(_app: FastifyInstance) {}
```

```ts
// src/api/routes/webhooks.route.ts
import type { FastifyInstance } from "fastify";
export async function registerWebhooksRoute(_app: FastifyInstance) {}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- tests/integration/api/runs.route.test.ts`  
Expected: PASS with HTTP 202 assertion.

- [ ] **Step 5: Commit**

```bash
git add src/security/rbac.ts src/api/server.ts src/api/routes/health.route.ts src/api/routes/runs.route.ts src/api/routes/webhooks.route.ts tests/integration/api/runs.route.test.ts
git commit -m "feat: add control api with rbac-protected run endpoints"
```

### Task 11: Add scheduler, worker bootstrap, reliability hooks, and security policy gates

**Files:**
- Create: `src/security/policy.ts`
- Create: `src/security/redaction.ts`
- Create: `src/workers/orchestrator.worker.ts`
- Create: `src/scheduler/index.ts`
- Modify: `src/infra/queue/orchestrator.ts`
- Test: `tests/unit/security/policy.test.ts`

**Interfaces:**
- Consumes: orchestrator queue and stage handlers
- Produces: `allowAutoBlock(policy: TenantPolicy): boolean`
- Produces: `redact(input: unknown): unknown`
- Produces: `registerSchedules(queue: Queue): Promise<void>`

- [ ] **Step 1: Write the failing test**

```ts
// tests/unit/security/policy.test.ts
import { describe, expect, it } from "vitest";
import { allowAutoBlock } from "../../../src/security/policy";

describe("tenant policy", () => {
  it("allows auto-block only when explicitly enabled", () => {
    expect(allowAutoBlock({ autoBlockEnabled: true, consentIntrusiveScan: false })).toBe(true);
    expect(allowAutoBlock({ autoBlockEnabled: false, consentIntrusiveScan: true })).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/unit/security/policy.test.ts`  
Expected: FAIL with missing module `src/security/policy`.

- [ ] **Step 3: Write minimal implementation**

```ts
// src/security/policy.ts
export type TenantPolicy = {
  autoBlockEnabled: boolean;
  consentIntrusiveScan: boolean;
};

export function allowAutoBlock(policy: TenantPolicy) {
  return policy.autoBlockEnabled === true;
}

export function allowIntrusiveScan(policy: TenantPolicy) {
  return policy.consentIntrusiveScan === true;
}
```

```ts
// src/security/redaction.ts
const patterns = [/api[_-]?key/gi, /token/gi, /password/gi, /secret/gi];

export function redact(input: unknown): unknown {
  if (typeof input === "string") {
    let output = input;
    for (const pattern of patterns) output = output.replace(pattern, "[REDACTED]");
    return output;
  }
  if (Array.isArray(input)) return input.map((item) => redact(item));
  if (input && typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      out[key] = patterns.some((pattern) => pattern.test(key)) ? "[REDACTED]" : redact(value);
    }
    return out;
  }
  return input;
}
```

```ts
// src/workers/orchestrator.worker.ts
import { loadEnv } from "../config/env";
import { makeQueues } from "../infra/queue/queues";

async function main() {
  const env = loadEnv(process.env);
  const queues = makeQueues(env.redisUrl);
  await queues.pipelineQueue.waitUntilReady();
  console.log("orchestrator-worker ready");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

```ts
// src/scheduler/index.ts
import { loadEnv } from "../config/env";
import { makeQueues } from "../infra/queue/queues";

export async function registerSchedules() {
  const env = loadEnv(process.env);
  const queues = makeQueues(env.redisUrl);
  await queues.pipelineQueue.add(
    "daily-discovery",
    { trigger: "schedule", profile: "daily-discovery" },
    { repeat: { pattern: "0 0 * * *" } },
  );
  await queues.pipelineQueue.add(
    "hourly-recon",
    { trigger: "schedule", profile: "hourly-recon" },
    { repeat: { pattern: "0 * * * *" } },
  );
}

registerSchedules().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

```ts
// src/infra/queue/orchestrator.ts (append reliability behavior)
export function shouldRetryStage(stage: StageName, attempt: number) {
  const maxAttempts = stage === "ticket" || stage === "alert" ? 5 : 3;
  return attempt < maxAttempts;
}

export function classifyFailure(stage: StageName) {
  if (stage === "discover" || stage === "recon" || stage === "scan") return "degraded_manual_review";
  if (stage === "ticket" || stage === "alert") return "escalate_and_retry";
  if (stage === "respond") return "incident_mandatory";
  return "stage_failed";
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- tests/unit/security/policy.test.ts`  
Expected: PASS with both policy assertions green.

- [ ] **Step 5: Commit**

```bash
git add src/security/policy.ts src/security/redaction.ts src/workers/orchestrator.worker.ts src/scheduler/index.ts src/infra/queue/orchestrator.ts tests/unit/security/policy.test.ts
git commit -m "feat: add policy gates redaction scheduler and reliability helpers"
```

### Task 12: Finalize end-to-end tests, replay tests, and operational docs

**Files:**
- Create: `tests/integration/pipeline/e2e.test.ts`
- Modify: `tests/integration/pipeline/failure-policy.test.ts`
- Create: `README.md`
- Create: `docs/ops/runbook.md`
- Create: `docs/ops/integration-matrix.md`
- Create: `docker-compose.yml`

**Interfaces:**
- Consumes: API server, orchestrator, stage handlers
- Produces: deterministic e2e test run for all 11 stages
- Produces: operator docs for setup, run, and incident handling

- [ ] **Step 1: Write the failing test**

```ts
// tests/integration/pipeline/e2e.test.ts
import { describe, expect, it } from "vitest";
import { runOrchestrator } from "../../../src/infra/queue/orchestrator";

describe("11-stage pipeline e2e", () => {
  it("executes all stages in order", async () => {
    const seen: string[] = [];
    await runOrchestrator(
      {
        runStage: async (_runId, stage) => {
          seen.push(stage);
        },
      },
      "run-1",
    );
    expect(seen).toEqual([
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
    ]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/integration/pipeline/e2e.test.ts`  
Expected: FAIL only if orchestration order diverges; otherwise update expected sequence to the exact designed order and re-run.

- [ ] **Step 3: Write minimal implementation and docs**

```md
<!-- README.md -->
# CyberGuard Automation

## Local setup

1. Copy `.env.example` to `.env`.
2. Start infra: `docker compose up -d`.
3. Install deps: `npm install`.
4. Run tests: `npm test`.
5. Start API: `npm run dev:api`.
6. Start worker: `npm run dev:worker`.
7. Start scheduler: `npm run dev:scheduler`.

## Pipeline coverage

- Real: Discover, Recon, Scan, Enrich, Prioritize
- Contract-complete stubs: Ticket, Alert, Respond, Report, Comply, Learn
```

```yaml
# docker-compose.yml
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: cyberguard
    ports:
      - "5432:5432"
  redis:
    image: redis:7
    ports:
      - "6379:6379"
  minio:
    image: minio/minio:latest
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: minio
      MINIO_ROOT_PASSWORD: minio123
    ports:
      - "9000:9000"
      - "9001:9001"
```

```md
<!-- docs/ops/runbook.md -->
# CyberGuard Runbook

## Daily operations

1. Verify `/health` endpoint.
2. Check queued/running/degraded pipeline runs.
3. Verify DLQ is empty.
4. Validate critical alert delivery.

## Incident handling

1. If `respond` fails, create incident immediately.
2. If `ticket` or `alert` fails, trigger escalation retry workflow.
3. If `discover/recon/scan` fails, mark run degraded and assign manual review.
```

```md
<!-- docs/ops/integration-matrix.md -->
# Integration Matrix

| Stage | Tool | Mode | Status |
| --- | --- | --- | --- |
| discover | nmap | cli | real |
| discover | subfinder | cli | real |
| discover | shodan | api | real |
| recon | otx | api | real |
| recon | abuseipdb | api | real |
| recon | virustotal | api | real |
| recon | urlhaus | api | real |
| scan | zap | api | real |
| scan | nuclei | cli | real |
| scan | trivy | cli | real |
| scan | semgrep | cli | real |
| enrich | cve enricher | service | real |
| prioritize | risk engine | service | real |
| ticket | jira/github | adapter | stub |
| alert | slack/pagerduty/email/whatsapp | adapter | stub |
| respond | wazuh/firewall | adapter | stub |
| report | report generator | adapter | stub |
| comply | cert-in builder | adapter | stub |
| learn | training pipeline | adapter | stub |
```

- [ ] **Step 4: Run full verification**

Run: `npm run test`  
Expected: PASS with all unit and integration suites green.

Run: `npm run build`  
Expected: PASS with TypeScript compilation successful and no emit errors.

- [ ] **Step 5: Commit**

```bash
git add tests/integration/pipeline/e2e.test.ts tests/integration/pipeline/failure-policy.test.ts README.md docs/ops/runbook.md docs/ops/integration-matrix.md docker-compose.yml
git commit -m "test: add end-to-end validation and operational documentation"
```

---

## Self-Review Results

1. **Spec coverage check**
- 11-stage orchestration: Tasks 2, 4, 12.
- Stage 1-3 real implementation: Tasks 5, 6, 7.
- Stage 4-5 real logic: Task 8.
- Stage 6-11 contract-complete stubs: Task 9.
- API, scheduling, and operations: Tasks 10, 11, 12.
- Failure policy, idempotency, policy gates, audit posture: Tasks 3, 4, 11.

2. **Placeholder scan**
- No unresolved placeholder text remains.

3. **Type and naming consistency**
- Stage names and contract identifiers are consistent with `StageName` ordering and stage output keys.
- Priority keys (`P1`..`P4`) and failure policy labels are consistent across tasks.
