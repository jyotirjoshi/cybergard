import { request } from "undici";

export type TrainingBatchAdapterConfig = {
  endpoint: string;
  authToken?: string;
};

export type CreateTrainingBatchResult = {
  batchId: string;
  stats?: unknown;
};

export type ModelUpdateResult = {
  status: string;
  requestId?: string;
};

export function makeTrainingBatchAdapter(config: TrainingBatchAdapterConfig) {
  return {
    async createBatch(feedbackItems: unknown[]): Promise<CreateTrainingBatchResult> {
      const headers: Record<string, string> = {
        accept: "application/json",
        "content-type": "application/json",
      };

      if (config.authToken) {
        headers.authorization = `Bearer ${config.authToken}`;
      }

      const { statusCode, body } = await request(`${config.endpoint.replace(/\/+$/, "")}/batches`, {
        method: "POST",
        headers,
        body: JSON.stringify({ feedbackItems }),
      });

      if (statusCode >= 400) {
        throw new Error(`training batch creation failed (${statusCode}): ${await body.text()}`);
      }

      const json = (await body.json()) as { batchId?: string; stats?: unknown };
      if (!json.batchId) {
        throw new Error("training batch creation failed: missing batchId");
      }

      return {
        batchId: json.batchId,
        stats: json.stats,
      };
    },

    async requestModelUpdate(batchId: string): Promise<ModelUpdateResult> {
      const headers: Record<string, string> = {
        accept: "application/json",
        "content-type": "application/json",
      };

      if (config.authToken) {
        headers.authorization = `Bearer ${config.authToken}`;
      }

      const { statusCode, body } = await request(`${config.endpoint.replace(/\/+$/, "")}/model-updates`, {
        method: "POST",
        headers,
        body: JSON.stringify({ batchId }),
      });

      if (statusCode >= 400) {
        throw new Error(`model update request failed (${statusCode}): ${await body.text()}`);
      }

      const json = (await body.json()) as { status?: string; requestId?: string };
      return {
        status: json.status ?? "queued",
        requestId: json.requestId,
      };
    },
  };
}
