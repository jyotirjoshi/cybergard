type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;
};

export function makeReportRepo(db: Queryable) {
  return {
    async upsertReportRecord(runId: string, payload: unknown) {
      await db.query(
        `insert into report_records (id, run_id, report_json)
         values ($1, $2, $3::jsonb)
         on conflict (run_id) do update
         set report_json = excluded.report_json,
             updated_at = now()`,
        [`report:${runId}`, runId, JSON.stringify(payload)],
      );
    },
  };
}
