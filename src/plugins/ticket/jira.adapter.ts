import { request } from "undici";

type TicketPriority = "P1" | "P2" | "P3" | "P4";

export type JiraIssueInput = {
  summary: string;
  description: string;
  priority?: TicketPriority;
  labels?: string[];
};

export type JiraAdapterConfig = {
  baseUrl: string;
  email: string;
  apiToken: string;
  projectKey: string;
  issueType?: string;
};

export type JiraIssueResult = {
  provider: "jira";
  key: string;
  url: string;
};

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}

function mapPriority(priority?: TicketPriority): string {
  if (priority === "P1") return "Highest";
  if (priority === "P2") return "High";
  if (priority === "P3") return "Medium";
  return "Low";
}

export function makeJiraAdapter(config: JiraAdapterConfig) {
  const baseUrl = normalizeBaseUrl(config.baseUrl);
  const issueType = config.issueType ?? "Task";

  return {
    async createIssue(input: JiraIssueInput): Promise<JiraIssueResult> {
      const auth = Buffer.from(`${config.email}:${config.apiToken}`).toString("base64");
      const payload = {
        fields: {
          project: { key: config.projectKey },
          summary: input.summary,
          description: {
            type: "doc",
            version: 1,
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: input.description }],
              },
            ],
          },
          issuetype: { name: issueType },
          priority: { name: mapPriority(input.priority) },
          labels: input.labels ?? ["security", "cyberguard"],
        },
      };

      const { statusCode, body } = await request(`${baseUrl}/rest/api/3/issue`, {
        method: "POST",
        headers: {
          authorization: `Basic ${auth}`,
          accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (statusCode >= 400) {
        const detail = await body.text();
        throw new Error(`jira issue creation failed (${statusCode}): ${detail}`);
      }

      const json = (await body.json()) as { key?: string };
      if (!json.key) {
        throw new Error("jira issue creation failed: missing issue key in response");
      }

      return {
        provider: "jira",
        key: json.key,
        url: `${baseUrl}/browse/${json.key}`,
      };
    },
  };
}
