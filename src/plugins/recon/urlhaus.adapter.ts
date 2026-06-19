import { request } from "undici";

export type UrlhausCheckResult = {
  malicious: boolean;
  source: "urlhaus";
  raw: unknown;
};

export function makeUrlhausAdapter() {
  return {
    async check(indicator: string): Promise<UrlhausCheckResult> {
      const body = new URLSearchParams({ host: indicator }).toString();

      const { body: responseBody } = await request("https://urlhaus-api.abuse.ch/v1/host/", {
        method: "POST",
        body,
        headers: {
          "content-type": "application/x-www-form-urlencoded",
        },
      });

      const json = (await responseBody.json()) as { query_status?: string; urls?: unknown[] };

      return {
        malicious: json.query_status === "ok" && Array.isArray(json.urls) && json.urls.length > 0,
        source: "urlhaus",
        raw: json,
      };
    },
  };
}
