type QueryResultRow = { id: string; status: string };
type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: QueryResultRow[] }>;
};

type CreateInput = {
  tenantId: string;
  scopeHash: string;
  scheduleWindow: string;
};

type UpsertInput = {
  runId: string;
  tenantId: string;
  scopeHash: string;
  scheduleWindow: string;
  status: string;
};

export function makePipelineRunRepo(db: Queryable) {
  return {
    async createPipelineRun(input: CreateInput) {
      const id = `run_${crypto.randomUUID()}`;
      const sql = `
        insert into pipeline_runs (id, tenant_id, scope_hash, schedule_window, status)
        values ($1, $2, $3, $4, 'queued')
        on conflict (tenant_id, scope_hash, schedule_window)
        do update set updated_at = pipeline_runs.updated_at
        returning id, status
      `;
      const result = await db.query(sql, [id, input.tenantId, input.scopeHash, input.scheduleWindow]);
      return result.rows[0];
    },

    async upsertPipelineRun(input: UpsertInput) {
      const sql = `
        insert into pipeline_runs (id, tenant_id, scope_hash, schedule_window, status)
        values ($1, $2, $3, $4, $5)
        on conflict (id) do update
        set tenant_id = excluded.tenant_id,
            scope_hash = excluded.scope_hash,
            schedule_window = excluded.schedule_window,
            status = excluded.status,
            updated_at = now()
        returning id, status
      `;
      const result = await db.query(sql, [
        input.runId,
        input.tenantId,
        input.scopeHash,
        input.scheduleWindow,
        input.status,
      ]);
      return result.rows[0];
    },

    async updatePipelineRunStatus(runId: string, status: string) {
      const sql = `
        update pipeline_runs
        set status = $2, updated_at = now()
        where id = $1
        returning id, status
      `;
      const result = await db.query(sql, [runId, status]);
      return result.rows[0] ?? null;
    },

    async getPipelineRun(runId: string): Promise<QueryResultRow | null> {
      const sql = `
        select id, status
        from pipeline_runs
        where id = $1
        limit 1
      `;
      const result = await db.query(sql, [runId]);
      return result.rows[0] ?? null;
    },
  };
}
