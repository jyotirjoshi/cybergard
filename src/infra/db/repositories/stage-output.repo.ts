import type { StageName } from "../../../domain/stages.js";

type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;
};

export function makeStageOutputRepo(db: Queryable) {
  return {
    async upsertStageOutput(runId: string, stage: StageName, output: unknown) {
      await db.query(
        `insert into stage_outputs (id, run_id, stage_name, output_json)
         values ($1, $2, $3, $4::jsonb)
         on conflict (run_id, stage_name) do update
         set output_json = excluded.output_json,
             updated_at = now()`,
        [`output:${runId}:${stage}`, runId, stage, JSON.stringify(output)],
      );
    },
  };
}
