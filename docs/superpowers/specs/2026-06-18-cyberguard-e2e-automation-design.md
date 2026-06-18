# CyberGuard End-to-End Automation Pipeline Design

Date: 2026-06-18
Owner: CyberGuard Platform Engineering
Status: Approved Design

## 1. Objective
Build an end-to-end security automation pipeline that covers the full lifecycle from discovery to compliance with continuous learning. The pipeline must run unattended after initial setup, preserve strong auditability, and support progressive integration of 50+ tools through plugin adapters.

## 2. Scope
This design covers Option 1 approved by the user:

1. Full 11-stage orchestration skeleton with production-grade architecture.
2. Real implementation for Stage 1-3 in V1:
   - Discover
   - Recon
   - Scan
3. Real implementation for Stage 4-5 logic in V1:
   - Enrich
   - Prioritize
4. Stage 6-11 adapter stubs fully wired with typed contracts and end-to-end data flow.
5. New standalone repository at `C:\Users\spars\cyberguard-automation`.
6. Primary stack: Node.js + TypeScript.

## 3. Non-Goals (V1)

1. Full production-grade integration for all 50+ tools in first release.
2. Multi-region HA deployment templates.
3. Full SOC UI portal in first milestone.
4. Automatic policy authoring from natural language.

## 4. Architecture

### 4.1 Service Topology

1. `control-api` (Fastify)
   - Trigger pipeline runs (manual, scheduled, webhook).
   - Expose run status and stage-level observability endpoints.
   - Validate tenant integration configuration.

2. `orchestrator-worker` (BullMQ)
   - Execute 11-stage state machine.
   - Manage retries, stage timeouts, and transition rules.
   - Enforce idempotency and run-level locking.

3. `stage-workers` (BullMQ consumers)
   - One logical worker per stage:
     - discover
     - recon
     - scan
     - enrich
     - prioritize
     - ticket
     - alert
     - respond
     - report
     - comply
     - learn

4. `scheduler`
   - Creates repeatable jobs:
     - daily discovery
     - hourly threat intel recon
     - ad-hoc critical scans

### 4.2 Infrastructure

1. Postgres: source of truth for assets, findings, stage outputs, incidents, reports, compliance records, and audit trails.
2. Redis: BullMQ backend, distributed locking, throttling, and run coordination.
3. Object storage (S3-compatible): scanner artifacts, enriched evidence bundles, generated reports.
4. Secrets abstraction:
   - local: `.env`
   - production: vault adapter

### 4.3 Plugin Adapter Model

1. Each integration is an adapter under `plugins/<stage>/<tool>.adapter.ts`.
2. Adapter input and output are schema-validated and normalized.
3. Raw tool response is stored as immutable artifact.
4. Adapter failures are isolated and reported at stage-level.

## 5. Eleven-Stage Pipeline Design

Stage chaining is strict: output of stage N is typed input of stage N+1.

### Stage 01: Discover

Tools: Nmap, Subfinder, Shodan

Flow:
1. Discover internet-facing and internal assets by scope.
2. Detect open ports, services, OS hints.
3. Flag newly observed assets.

Output:
1. Updated asset inventory.
2. Snapshot artifact with evidence and deltas.

### Stage 02: Recon

Tools: OTX, AbuseIPDB, VirusTotal, URLhaus

Flow:
1. Query intel providers for discovered assets.
2. Correlate malicious indicators.
3. Generate block candidates.

Output:
1. Intel matches.
2. Malicious asset flags.
3. Trigger recommendations for active response branch.

### Stage 03: Scan

Tools: OWASP ZAP, Nuclei, Trivy, Semgrep

Flow:
1. Run automated VAPT across web, network, code, container contexts.
2. Normalize outputs to common finding schema.
3. Deduplicate and map CVSS.

Output:
1. Normalized findings set.
2. Dedupe statistics.
3. Scanner artifacts for evidence.

### Stage 04: Enrich

Tools: CVE Enricher Node, CyberGuard AI, NVD context

Flow:
1. Expand findings with exploitability, references, patch options.
2. Add human-readable AI explanation.

Output:
1. Enriched findings with context and remediation notes.

### Stage 05: Prioritize

Tools: AI Priority Engine

Flow:
1. Compute risk score using CVSS, exploit availability, asset criticality.
2. Map to P1-P4 queue.

Output:
1. Priority queue with scoring trace.

### Stage 06: Ticket

Tools: Jira, GitHub Issues

Flow:
1. Auto-create tickets for P1/P2 findings.
2. Assign owner and SLA.

Output:
1. Ticket references and sync state.

### Stage 07: Alert

Tools: Slack, WhatsApp, PagerDuty, Email

Flow:
1. Dispatch critical alerts multi-channel.
2. Track acknowledgments and escalation.

Output:
1. Delivery and acknowledgment states.

### Stage 08: Respond

Tools: Wazuh active response, firewall APIs

Flow:
1. Execute policy-approved block, isolate, kill actions.
2. Record rollback token when applicable.

Output:
1. Action outcomes and manual follow-up flags.

### Stage 09: Report

Tools: Security report generator

Flow:
1. Build vulnerability report, executive summary, and CERT-style appendix.
2. Publish artifacts and dashboard payload.

Output:
1. PDF reports and evidence links.

### Stage 10: Comply

Tools: India compliance checker, CERT-In builder

Flow:
1. Build CERT-In draft package for relevant incidents.
2. Identify ISO/DPDP control gaps.

Output:
1. Compliance case records and deadline alerts.

### Stage 11: Learn

Tools: CyberGuard AI training pipeline

Flow:
1. Collect analyst feedback and false-positive labels.
2. Build monthly training batch metadata.

Output:
1. Model improvement input bundle and trend metrics.

## 6. Data Model

Core tables:

1. `tenants`
2. `assets`
3. `asset_snapshots`
4. `pipeline_runs`
5. `pipeline_stage_runs`
6. `findings_raw`
7. `findings_normalized`
8. `finding_enrichment`
9. `risk_scores`
10. `tickets`
11. `alerts`
12. `responses`
13. `reports`
14. `compliance_cases`
15. `feedback_items`
16. `audit_events`

Key principles:

1. Every stage writes durable state.
2. Raw and normalized evidence are both retained.
3. All external side effects are auditable.

## 7. Stage Contracts (Typed I/O)

1. `discover.out`
   - `assets[]`
   - `new_assets[]`
   - `inventory_delta`

2. `recon.out`
   - `intel_matches[]`
   - `malicious_assets[]`
   - `block_candidates[]`

3. `scan.out`
   - `raw_findings[]`
   - `normalized_findings[]`
   - `dedupe_stats`

4. `enrich.out`
   - `enriched_findings[]`
   - `exploit_refs[]`
   - `patch_refs[]`

5. `prioritize.out`
   - `priority_queue[]`
   - `p1_p2_count`
   - `scoring_trace`

6. `ticket.out`
   - `created_tickets[]`
   - `ticket_failures[]`

7. `alert.out`
   - `alert_dispatches[]`
   - `unacked_critical[]`

8. `respond.out`
   - `actions_taken[]`
   - `actions_failed[]`
   - `requires_manual[]`

9. `report.out`
   - `report_ids[]`
   - `pdf_artifacts[]`
   - `dashboard_payload`

10. `comply.out`
   - `certin_drafts[]`
   - `control_gaps[]`
   - `deadline_alerts[]`

11. `learn.out`
   - `training_batch_id`
   - `feedback_stats`
   - `model_update_request`

## 8. Idempotency and Deduplication

1. Run idempotency key:
   - `tenant_id + scope_hash + schedule_window`
2. Finding fingerprint:
   - `asset_id + vuln_key + location + evidence_hash`
3. External side-effect idempotency keys:
   - `ticket_key`
   - `alert_key`
   - `response_key`

## 9. Reliability and Failure Policy

1. Retry strategy per adapter: exponential backoff with capped attempts.
2. Dead-letter queue per stage for poison jobs.
3. Stage timeout and stuck-job heartbeat monitoring.
4. Failure policy:
   - Discover/Recon/Scan failure: mark run degraded and require manual review.
   - Ticket/Alert failure: mandatory immediate retry and escalation event.
   - Respond failure: mandatory incident event; never fail silently.
5. Partial-success mode supported with explicit `requires_manual` flags.

## 10. Security and Governance

1. RBAC roles:
   - admin
   - soc_analyst
   - auditor
   - integrations_bot
2. Tenant-isolated credentials with encrypted storage.
3. Sensitive actions require policy gates:
   - active response auto-block only if tenant policy enables it
   - consent-gated intrusive scan actions
4. Data controls:
   - PII redaction in logs
   - TLS for in-transit traffic
   - encryption at rest
5. Audit:
   - immutable audit events for all external actions
   - tamper-evident chain hash

## 11. Tool Integration Directory Mapping

Plugin types used:

1. REST API plugin
2. CLI wrapper
3. Docker API
4. Webhook receiver
5. Web automation

V1 implementation priority map:

1. Stage 1-3 tools: real integration.
2. Stage 4-5 tools: real logic plus selected live sources.
3. Stage 6-11 tools: contract-complete adapters with at least one live provider where feasible.
4. Remaining tools in declared Phase 2/3 remain planned and represented in adapter registry.

## 12. Rollout Plan

### Phase A

1. Build skeleton and core infra.
2. Implement Discover, Recon, Scan fully.
3. Persist artifacts and normalized findings.

### Phase B

1. Implement Enrich and Prioritize fully.
2. Deliver deterministic P1-P4 scoring.

### Phase C

1. Wire Ticket, Alert, Respond, Report, Comply, Learn with complete contracts.
2. Add real provider coverage incrementally.
3. Finalize operator runbooks and dashboards.

## 13. Testing Strategy

1. Unit tests:
   - transformer logic
   - scoring engine
   - dedupe and idempotency
2. Contract tests:
   - every adapter I/O schema
3. Integration tests:
   - full 11-stage happy path
   - stage-level failure injection
4. Replay tests:
   - deterministic reruns from stored artifacts
5. Security tests:
   - authz controls
   - secret leakage checks
   - audit integrity checks
6. E2E smoke:
   - single tenant, expected ticket and alert generation path

## 14. Acceptance Criteria

1. A single run can execute through all 11 stages with typed stage handoff.
2. Stage 1-3 produce real findings on scoped targets.
3. Stage 4-5 produce explainable prioritized output.
4. Stage 6-11 execute contract-compliant adapters and persist outcomes.
5. Audit records exist for all external side effects.
6. Automated tests pass for unit, contract, and integration minimum gates.

## 15. Risks and Mitigations

1. API quota exhaustion
   - Mitigation: cache and provider fallback chain.
2. False positives from automated scanning
   - Mitigation: enrichment confidence and feedback loop.
3. Over-aggressive active response
   - Mitigation: policy gate + dry-run mode + allowlist.
4. Multi-tool schema drift
   - Mitigation: adapter contract tests in CI.

## 16. Implementation Readiness

Design is implementation-ready for planning and task breakdown under the approved stack and scope.
