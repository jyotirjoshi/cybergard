type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;
};

export function makeLearningRepo(db: Queryable) {
  return {
    async upsertLearningRecord(runId: string, payload: unknown) {
      await db.query(
        `insert into learning_records (id, run_id, learning_json)
         values ($1, $2, $3::jsonb)
         on conflict (run_id) do update
         set learning_json = excluded.learning_json,
             updated_at = now()`,
        [`learning:${runId}`, runId, JSON.stringify(payload)],
      );
    },
  };
}
