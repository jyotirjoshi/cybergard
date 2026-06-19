import { request } from "undici";

export type MispCheckResult = {
  malicious: boolean;
  source: "misp";
  raw: unknown;
};

export function makeMispAdapter(baseUrl: string, apiKey: string) {
  const normalizedBaseUrl = baseUrl.replace(/\/+$/, "");

  return {
    async check(indicator: string): Promise<MispCheckResult> {
      const { statusCode, body } = await request(`${normalizedBaseUrl}/attributes/restSearch`, {
        method: "POST",
        headers: {
          authorization: apiKey,
          accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          value: indicator,
          limit: 10,
        }),
      });

      if (statusCode >= 400) {
        throw new Error(`misp lookup failed (${statusCode}): ${await body.text()}`);
      }

      const json = (await body.json()) as { response?: { Attribute?: unknown[] } };
      const hits = json.response?.Attribute ?? [];
      return {
        malicious: Array.isArray(hits) && hits.length > 0,
        source: "misp",
        raw: json,
      };
    },
  };
}
