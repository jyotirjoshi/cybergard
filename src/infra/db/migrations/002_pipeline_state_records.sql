create table if not exists stage_outputs (
  id text primary key,
  run_id text not null references pipeline_runs(id),
  stage_name text not null,
  output_json jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (run_id, stage_name)
);

create table if not exists incident_records (
  id text primary key,
  run_id text not null references pipeline_runs(id) unique,
  incidents_json jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists report_records (
  id text primary key,
  run_id text not null references pipeline_runs(id) unique,
  report_json jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists compliance_records (
  id text primary key,
  run_id text not null references pipeline_runs(id) unique,
  compliance_json jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists learning_records (
  id text primary key,
  run_id text not null references pipeline_runs(id) unique,
  learning_json jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
