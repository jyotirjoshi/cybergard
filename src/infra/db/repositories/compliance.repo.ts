type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;
};

export function makeComplianceRepo(db: Queryable) {
  return {
    async upsertComplianceRecord(runId: string, payload: unknown) {
      await db.query(
        `insert into compliance_records (id, run_id, compliance_json)
         values ($1, $2, $3::jsonb)
         on conflict (run_id) do update
         set compliance_json = excluded.compliance_json,
             updated_at = now()`,
        [`compliance:${runId}`, runId, JSON.stringify(payload)],
      );
    },
  };
}
