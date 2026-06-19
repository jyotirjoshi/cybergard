import { request } from "undici";

export type VirusTotalCheckResult = {
  malicious: boolean;
  source: "virustotal";
  raw: unknown;
};

export function makeVirusTotalAdapter(apiKey: string) {
  return {
    async check(indicator: string): Promise<VirusTotalCheckResult> {
      const encoded = encodeURIComponent(indicator);
      const { body } = await request(`https://www.virustotal.com/api/v3/ip_addresses/${encoded}`, {
        headers: { "x-apikey": apiKey },
      });

      const json = (await body.json()) as {
        data?: { attributes?: { last_analysis_stats?: { malicious?: number } } };
      };

      return {
        malicious: Number(json.data?.attributes?.last_analysis_stats?.malicious ?? 0) > 0,
        source: "virustotal",
        raw: json,
      };
    },
  };
}
