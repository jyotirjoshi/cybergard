# CyberGuard Runbook

## Daily Operations

1. Verify `/health` endpoint from the control API.
2. Verify `/ready` endpoint is `ready` before processing production traffic.
3. Scrape `/metrics` if `ENABLE_METRICS_ENDPOINT=true` and alert on `cyberguard_health_failed_checks > 0`.
4. Check queued, running, and degraded pipeline runs.
5. Verify DLQ is empty.
6. Validate critical alert delivery paths.

## Incident Handling

1. If `respond` fails, create an incident immediately.
2. If `ticket` or `alert` fails, trigger escalation retry workflow.
3. If `discover`, `recon`, or `scan` fails, mark run degraded and assign manual review.

## Operational Checks

1. Redis connectivity for BullMQ workers.
2. Postgres connectivity for state persistence.
3. Scanner adapter credentials and rate limits.
4. Report generation and delivery jobs.
5. SIEM + communication sinks (Teams/Splunk/Sentinel/Prometheus) endpoint health.
6. Ticketing sinks (Jira/GitHub/GitLab/Freshdesk) API health.

## Startup Hardening

1. Set `VALIDATE_CREDENTIALS_ON_START=true` in all runtime roles.
2. Set `VALIDATE_LIVE_ENDPOINTS=true` for staging/prod to detect unreachable external APIs early.
3. Set `STRICT_STARTUP_VALIDATION=true` in prod to fail fast on credential or endpoint errors.
4. Use `*_FILE` env vars for secrets (example: `JIRA_API_TOKEN_FILE=/run/secrets/jira_token`) to avoid plaintext tokens in env files.

## Smoke Runs

1. Staging smoke run: `npm run smoke:staging`
2. Production smoke run: `npm run smoke:prod`
3. Override targets when needed:
   - `SMOKE_TARGETS=10.0.0.10,10.0.0.11`
   - `SMOKE_DOMAINS=example.com,corp.example.com`
   - `SMOKE_URLS=https://app.example.com,https://api.example.com`
