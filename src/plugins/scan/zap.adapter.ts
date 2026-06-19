import { request } from "undici";

export function makeZapAdapter(baseUrl: string) {
  return {
    async scan(urls: string[]) {
      const findings: Array<{ source: "zap"; url: string; raw: unknown }> = [];

      for (const url of urls) {
        const { body } = await request(`${baseUrl}/JSON/ascan/action/scan/?url=${encodeURIComponent(url)}`);
        findings.push({
          source: "zap",
          url,
          raw: await body.json(),
        });
      }

      return findings;
    },
  };
}
