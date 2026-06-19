# CyberGuard Automation

## Local Setup

1. Copy `.env.example` to `.env`.
2. Start infrastructure services: `docker compose up -d`.
3. Install dependencies: `npm install`.
4. Run tests: `npm test`.
5. Start API: `npm run dev:api`.
6. Start worker: `npm run dev:worker`.
7. Start scheduler: `npm run dev:scheduler`.
8. Run migrations manually when needed: `npm run dev:migrate`.

## Pipeline Coverage

- Real: Discover, Recon, Scan, Enrich, Prioritize
- Adapter-driven (with safe fallback stubs when unconfigured): Ticket, Alert, Respond, Report, Comply, Learn

## Adapter Runtime

- Adapter wiring is environment-driven via `src/runtime/stage-handlers.ts`.
- The orchestrator worker now consumes `pipeline.run` jobs and executes all 11 stages in-order.
- Set integration keys/URLs in `.env` and enable scanner/recon flags to switch from fallback stubs to live adapters (`ENABLE_DISCOVER_*`, `ENABLE_RECON_*`, `ENABLE_SCAN_*`).

## Persistence Model

- Worker execution now persists run status, per-stage lifecycle, and stage outputs into Postgres.
- Discover assets and normalized scan findings are persisted to `assets` and `findings_normalized`.
- Respond/Report/Comply/Learn stage artifacts are persisted to dedicated record tables, with chained audit events.
- Set `MIGRATE_ON_START=true` to auto-run SQL migrations at API/worker/scheduler startup.

## Runtime Roles

- Control API: `src/api/server.ts`
- Orchestrator worker: `src/workers/orchestrator.worker.ts`
- Stage worker dispatch helper: `src/workers/stage.worker.ts`
- Scheduler: `src/scheduler/index.ts`
