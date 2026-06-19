type TrainingPipelineAdapter = {
  createBatch: (feedbackItems: unknown[]) => Promise<{ batchId: string; stats?: unknown }>;
  requestModelUpdate?: (batchId: string) => Promise<{ status: string; requestId?: string }>;
};

type LearnServiceDeps = {
  trainingPipeline?: TrainingPipelineAdapter;
};

export function makeLearnService(deps: LearnServiceDeps = {}) {
  return {
    async runLearnStage(input: { feedback_items: unknown[] }) {
      if (!deps.trainingPipeline) {
        return {
          training_batch_id: `train-${Date.now()}`,
          feedback_stats: { count: input.feedback_items.length },
          model_update_request: { status: "queued" },
        };
      }

      const batch = await deps.trainingPipeline.createBatch(input.feedback_items);
      const modelUpdate = deps.trainingPipeline.requestModelUpdate
        ? await deps.trainingPipeline.requestModelUpdate(batch.batchId)
        : { status: "queued" };

      return {
        training_batch_id: batch.batchId,
        feedback_stats: batch.stats ?? { count: input.feedback_items.length },
        model_update_request: modelUpdate,
      };
    },
  };
}
