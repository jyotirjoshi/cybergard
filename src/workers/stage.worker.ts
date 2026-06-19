import type { AppEnv } from "../config/env.js";
import type { StageOutputMap } from "../domain/contracts.js";
import type { StageName } from "../domain/stages.js";
import { makeStageRuntime, type PipelineRunSeed } from "../runtime/stage-handlers.js";

export type StageHandlers = Record<StageName, (input: any) => Promise<any>>;

export async function runStage(handlers: StageHandlers, stage: StageName, input: any) {
  return handlers[stage](input);
}

export function makePipelineStageRunner(env: AppEnv) {
  const runtime = makeStageRuntime(env);

  return {
    stageHandlers: runtime.stageHandlers,
    setRunSeed(runId: string, seed: PipelineRunSeed) {
      runtime.setRunSeed(runId, seed);
    },
    runStageForRun<S extends StageName>(runId: string, stage: S): Promise<StageOutputMap[S]> {
      return runtime.runStageForRun(runId, stage);
    },
    getRunState(runId: string) {
      return runtime.getRunState(runId);
    },
    clearRun(runId: string) {
      runtime.clearRun(runId);
    },
  };
}
