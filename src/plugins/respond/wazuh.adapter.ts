import { request } from "undici";

export type WazuhAdapterConfig = {
  baseUrl: string;
  authToken: string;
  apiPath?: string;
};

export function makeWazuhAdapter(config: WazuhAdapterConfig) {
  const baseUrl = config.baseUrl.replace(/\/+$/, "");
  const apiPath = config.apiPath ?? "/active-response";

  return {
    async block(target: string): Promise<{ ok: boolean; raw?: unknown }> {
      const { statusCode, body } = await request(`${baseUrl}${apiPath}`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${config.authToken}`,
          accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          command: "add",
          parameters: {
            alert: {
              srcip: target,
            },
          },
        }),
      });

      if (statusCode >= 400) {
        const detail = await body.text();
        throw new Error(`wazuh block failed (${statusCode}): ${detail}`);
      }

      return {
        ok: true,
        raw: await body.json(),
      };
    },
  };
}
