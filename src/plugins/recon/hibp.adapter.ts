import { request } from "undici";

export type HibpCheckResult = {
  malicious: boolean;
  source: "hibp";
  raw: unknown;
};

export function makeHibpAdapter(apiKey: string) {
  return {
    async check(indicator: string): Promise<HibpCheckResult> {
      const domain = indicator.replace(/^https?:\/\//i, "").split("/")[0] ?? indicator;
      const encoded = encodeURIComponent(domain);
      const { statusCode, body } = await request(`https://haveibeenpwned.com/api/v3/breacheddomain/${encoded}`, {
        headers: {
          "hibp-api-key": apiKey,
          "user-agent": "cyberguard-automation",
        },
      });

      if (statusCode === 404) {
        return {
          malicious: false,
          source: "hibp",
          raw: { message: "no breach data" },
        };
      }

      const json = await body.json();
      return {
        malicious: Array.isArray(json) && json.length > 0,
        source: "hibp",
        raw: json,
      };
    },
  };
}
