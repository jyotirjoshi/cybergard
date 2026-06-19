import { describe, expect, it } from "vitest";
import { makeLearnService } from "../../../src/stages/learn/learn.service";

describe("learn service", () => {
  it("uses training pipeline adapter for batch + model update", async () => {
    const service = makeLearnService({
      trainingPipeline: {
        createBatch: async () => ({ batchId: "batch-100", stats: { count: 2, approved: 2 } }),
        requestModelUpdate: async () => ({ status: "queued", requestId: "mu-55" }),
      },
    });

    const out = await service.runLearnStage({ feedback_items: [{ id: 1 }, { id: 2 }] });

    expect(out.training_batch_id).toBe("batch-100");
    expect(out.feedback_stats).toEqual({ count: 2, approved: 2 });
    expect(out.model_update_request).toEqual({ status: "queued", requestId: "mu-55" });
  });
});
