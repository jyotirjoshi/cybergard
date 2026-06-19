import { request } from "undici";

export type ShodanObservation = {
  ip: string;
  port: number;
  product?: string;
};

export function makeShodanAdapter(apiKey: string) {
  return {
    async lookup(ip: string): Promise<ShodanObservation[]> {
      const encodedIp = encodeURIComponent(ip);
      const encodedKey = encodeURIComponent(apiKey);
      const url = `https://api.shodan.io/shodan/host/${encodedIp}?key=${encodedKey}`;

      const { body } = await request(url);
      const json = (await body.json()) as { data?: Array<{ port: number; product?: string }> };

      return (json.data ?? []).map((entry) => ({
        ip,
        port: entry.port,
        product: entry.product,
      }));
    },
  };
}
