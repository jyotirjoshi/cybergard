type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;
};

export function makeIncidentRepo(db: Queryable) {
  return {
    async upsertIncidentRecord(runId: string, payload: unknown) {
      await db.query(
        `insert into incident_records (id, run_id, incidents_json)
         values ($1, $2, $3::jsonb)
         on conflict (run_id) do update
         set incidents_json = excluded.incidents_json,
             updated_at = now()`,
        [`incident:${runId}`, runId, JSON.stringify(payload)],
      );
    },
  };
}
