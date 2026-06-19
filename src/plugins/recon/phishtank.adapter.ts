import { request } from "undici";

export type PhishTankCheckResult = {
  malicious: boolean;
  source: "phishtank";
  raw: unknown;
};

export function makePhishTankAdapter(apiKey?: string) {
  return {
    async check(indicator: string): Promise<PhishTankCheckResult> {
      const form = new URLSearchParams();
      form.set("url", indicator.startsWith("http") ? indicator : `http://${indicator}`);
      if (apiKey) {
        form.set("app_key", apiKey);
      }

      const { body } = await request("https://checkurl.phishtank.com/checkurl/", {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          "user-agent": "cyberguard-automation",
        },
        body: form.toString(),
      });

      const json = (await body.json()) as { results?: { valid?: boolean; in_database?: boolean } };
      const malicious = Boolean(json.results?.valid && json.results?.in_database);

      return {
        malicious,
        source: "phishtank",
        raw: json,
      };
    },
  };
}
