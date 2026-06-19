export function makeLearnService() {
  return {
    async runLearnStage(input: { feedback_items: any[] }) {
      return {
        training_batch_id: `train-${Date.now()}`,
        feedback_stats: { count: input.feedback_items.length },
        model_update_request: { status: "queued" },
      };
    },
  };
}
