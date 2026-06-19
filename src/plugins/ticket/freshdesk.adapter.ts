import { request } from "undici";

type TicketPriority = "P1" | "P2" | "P3" | "P4";

export type FreshdeskIssueInput = {
  title: string;
  body: string;
  priority?: TicketPriority;
  labels?: string[];
};

export type FreshdeskAdapterConfig = {
  baseUrl: string;
  apiKey: string;
  requesterEmail: string;
};

export type FreshdeskIssueResult = {
  provider: "freshdesk";
  key: string;
  url?: string;
};

function mapPriority(priority?: TicketPriority): 1 | 2 | 3 | 4 {
  if (priority === "P1") return 4;
  if (priority === "P2") return 3;
  if (priority === "P3") return 2;
  return 1;
}

export function makeFreshdeskAdapter(config: FreshdeskAdapterConfig) {
  const normalizedBaseUrl = config.baseUrl.replace(/\/+$/, "");
  const auth = Buffer.from(`${config.apiKey}:X`).toString("base64");

  return {
    async createIssue(input: FreshdeskIssueInput): Promise<FreshdeskIssueResult> {
      const { statusCode, body } = await request(`${normalizedBaseUrl}/api/v2/tickets`, {
        method: "POST",
        headers: {
          authorization: `Basic ${auth}`,
          accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          email: config.requesterEmail,
          subject: input.title,
          description: input.body,
          status: 2,
          priority: mapPriority(input.priority),
          tags: input.labels ?? ["security", "cyberguard"],
        }),
      });

      if (statusCode >= 400) {
        throw new Error(`freshdesk ticket creation failed (${statusCode}): ${await body.text()}`);
      }

      const json = (await body.json()) as { id?: number };
      if (!json.id) {
        throw new Error("freshdesk ticket creation failed: missing id in response");
      }

      return {
        provider: "freshdesk",
        key: String(json.id),
        url: `${normalizedBaseUrl}/a/tickets/${json.id}`,
      };
    },
  };
}
