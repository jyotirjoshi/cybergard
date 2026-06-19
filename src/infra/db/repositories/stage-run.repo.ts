import type { StageName } from "../../../domain/stages.js";

type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;
};

function stageRunId(runId: string, stage: StageName): string {
  return `${runId}:${stage}`;
}

export function makeStageRunRepo(db: Queryable) {
  return {
    async startStage(runId: string, stage: StageName) {
      await db.query(
        `insert into pipeline_stage_runs (id, run_id, stage_name, status, attempts, started_at, finished_at, error_json)
         values ($1, $2, $3, 'running', 1, now(), null, null)
         on conflict (id) do update
         set status = 'running',
             attempts = pipeline_stage_runs.attempts + 1,
             started_at = now(),
             finished_at = null,
             error_json = null`,
        [stageRunId(runId, stage), runId, stage],
      );
    },

    async completeStage(runId: string, stage: StageName) {
      await db.query(
        `update pipeline_stage_runs
         set status = 'completed',
             finished_at = now(),
             error_json = null
         where id = $1`,
        [stageRunId(runId, stage)],
      );
    },

    async failStage(runId: string, stage: StageName, error: unknown) {
      await db.query(
        `update pipeline_stage_runs
         set status = 'failed',
             finished_at = now(),
             error_json = $2::jsonb
         where id = $1`,
        [stageRunId(runId, stage), JSON.stringify(error)],
      );
    },
  };
}
