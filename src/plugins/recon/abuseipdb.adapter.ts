import { request } from "undici";

export type AbuseIpDbCheckResult = {
  malicious: boolean;
  source: "abuseipdb";
  raw: unknown;
};

export function makeAbuseIpDbAdapter(apiKey: string) {
  return {
    async check(ip: string): Promise<AbuseIpDbCheckResult> {
      const encodedIp = encodeURIComponent(ip);
      const { body } = await request(`https://api.abuseipdb.com/api/v2/check?ipAddress=${encodedIp}`, {
        headers: {
          Key: apiKey,
          Accept: "application/json",
        },
      });

      const json = (await body.json()) as { data?: { abuseConfidenceScore?: number } };
      return {
        malicious: Number(json.data?.abuseConfidenceScore ?? 0) > 50,
        source: "abuseipdb",
        raw: json,
      };
    },
  };
}
