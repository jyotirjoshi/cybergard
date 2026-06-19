# CyberGuard Runbook

## Daily Operations

1. Verify `/health` endpoint from the control API.
2. Check queued, running, and degraded pipeline runs.
3. Verify DLQ is empty.
4. Validate critical alert delivery paths.

## Incident Handling

1. If `respond` fails, create an incident immediately.
2. If `ticket` or `alert` fails, trigger escalation retry workflow.
3. If `discover`, `recon`, or `scan` fails, mark run degraded and assign manual review.

## Operational Checks

1. Redis connectivity for BullMQ workers.
2. Postgres connectivity for state persistence.
3. Scanner adapter credentials and rate limits.
4. Report generation and delivery jobs.
