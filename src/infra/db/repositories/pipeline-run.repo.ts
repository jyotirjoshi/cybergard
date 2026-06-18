type QueryResultRow = { id: string; status: string };
type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: QueryResultRow[] }>;
};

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
        on conflict (tenant_id, scope_hash, schedule_window)
        do update set updated_at = pipeline_runs.updated_at
        returning id, status
      `;
      const result = await db.query(sql, [id, input.tenantId, input.scopeHash, input.scheduleWindow]);
      return result.rows[0];
    },
  };
}
