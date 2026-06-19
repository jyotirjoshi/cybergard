# CyberGuard Automation

## Local Setup

1. Copy `.env.example` to `.env`.
2. Start infrastructure services: `docker compose up -d`.
3. Install dependencies: `npm install`.
4. Run tests: `npm test`.
5. Start API: `npm run dev:api`.
6. Start worker: `npm run dev:worker`.
7. Start scheduler: `npm run dev:scheduler`.

## Pipeline Coverage

- Real: Discover, Recon, Scan, Enrich, Prioritize
- Contract-complete stubs: Ticket, Alert, Respond, Report, Comply, Learn

## Runtime Roles

- Control API: `src/api/server.ts`
- Orchestrator worker: `src/workers/orchestrator.worker.ts`
- Stage worker dispatch helper: `src/workers/stage.worker.ts`
- Scheduler: `src/scheduler/index.ts`
