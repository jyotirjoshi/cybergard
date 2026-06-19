import type { StageName } from "../domain/stages.js";

export type StageHandlers = Record<StageName, (input: any) => Promise<any>>;

export async function runStage(handlers: StageHandlers, stage: StageName, input: any) {
  return handlers[stage](input);
}
