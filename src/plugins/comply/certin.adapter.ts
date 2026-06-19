import { request } from "undici";

export type CertInAdapterConfig = {
  endpoint: string;
  authToken?: string;
};

export type CertInDraftResult = {
  id: string;
  reference?: string;
};

export function makeCertInAdapter(config: CertInAdapterConfig) {
  return {
    async createIncidentDraft(incident: unknown, index: number): Promise<CertInDraftResult> {
      const headers: Record<string, string> = {
        accept: "application/json",
        "content-type": "application/json",
      };

      if (config.authToken) {
        headers.authorization = `Bearer ${config.authToken}`;
      }

      const { statusCode, body } = await request(config.endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({ incident, index }),
      });

      if (statusCode >= 400) {
        throw new Error(`cert-in draft creation failed (${statusCode}): ${await body.text()}`);
      }

      const json = (await body.json()) as { id?: string; reference?: string };
      if (!json.id) {
        throw new Error("cert-in draft creation failed: missing id");
      }

      return { id: json.id, reference: json.reference };
    },
  };
}
