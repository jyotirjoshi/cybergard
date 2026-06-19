import { request } from "undici";

export type FirewallAdapterConfig = {
  baseUrl: string;
  apiKey?: string;
  blockPath?: string;
};

export function makeFirewallAdapter(config: FirewallAdapterConfig) {
  const baseUrl = config.baseUrl.replace(/\/+$/, "");
  const blockPath = config.blockPath ?? "/api/v1/blocklist";

  return {
    async blockIp(target: string): Promise<{ ok: boolean; raw?: unknown }> {
      const headers: Record<string, string> = {
        accept: "application/json",
        "content-type": "application/json",
      };

      if (config.apiKey) {
        headers["x-api-key"] = config.apiKey;
      }

      const { statusCode, headers: responseHeaders, body } = await request(`${baseUrl}${blockPath}`, {
        method: "POST",
        headers,
        body: JSON.stringify({ ip: target, action: "block" }),
      });

      if (statusCode >= 400) {
        return {
          ok: false,
          raw: await body.text(),
        };
      }

      const contentType = responseHeaders["content-type"];
      if (typeof contentType === "string" && contentType.includes("application/json")) {
        return {
          ok: true,
          raw: await body.json(),
        };
      }

      return {
        ok: true,
        raw: await body.text(),
      };
    },
  };
}
