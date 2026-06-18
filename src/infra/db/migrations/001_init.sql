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
  location text not null,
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
