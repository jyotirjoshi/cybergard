import { request } from "undici";

export type OtxCheckResult = {
  malicious: boolean;
  source: "otx";
  raw: unknown;
};

export function makeOtxAdapter(apiKey: string) {
  return {
    async check(indicator: string): Promise<OtxCheckResult> {
      const encoded = encodeURIComponent(indicator);
      const { body } = await request(`https://otx.alienvault.com/api/v1/indicators/IPv4/${encoded}/general`, {
        headers: { "X-OTX-API-KEY": apiKey },
      });

      const json = (await body.json()) as { pulse_info?: { count?: number } };
      return {
        malicious: Boolean(json.pulse_info?.count),
        source: "otx",
        raw: json,
      };
    },
  };
}
