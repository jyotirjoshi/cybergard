import { request } from "undici";

type TicketPriority = "P1" | "P2" | "P3" | "P4";

export type GitlabIssueInput = {
  title: string;
  body: string;
  priority?: TicketPriority;
  labels?: string[];
};

export type GitlabAdapterConfig = {
  projectId: string;
  token: string;
  baseUrl?: string;
};

export type GitlabIssueResult = {
  provider: "gitlab";
  key: string;
  url: string;
};

function getBaseUrl(baseUrl?: string): string {
  return (baseUrl ?? "https://gitlab.com/api/v4").replace(/\/+$/, "");
}

function defaultLabels(priority?: TicketPriority): string {
  const labels = ["security", "cyberguard"];
  if (priority) {
    labels.push(priority.toLowerCase());
  }
  return labels.join(",");
}

export function makeGitlabAdapter(config: GitlabAdapterConfig) {
  const baseUrl = getBaseUrl(config.baseUrl);

  return {
    async createIssue(input: GitlabIssueInput): Promise<GitlabIssueResult> {
      const { statusCode, body } = await request(
        `${baseUrl}/projects/${encodeURIComponent(config.projectId)}/issues`,
        {
          method: "POST",
          headers: {
            "PRIVATE-TOKEN": config.token,
            accept: "application/json",
            "content-type": "application/json",
          },
          body: JSON.stringify({
            title: input.title,
            description: input.body,
            labels: (input.labels && input.labels.length > 0 ? input.labels.join(",") : defaultLabels(input.priority)),
          }),
        },
      );

      if (statusCode >= 400) {
        throw new Error(`gitlab issue creation failed (${statusCode}): ${await body.text()}`);
      }

      const json = (await body.json()) as { iid?: number; web_url?: string };
      if (!json.iid || !json.web_url) {
        throw new Error("gitlab issue creation failed: missing issue fields in response");
      }

      return {
        provider: "gitlab",
        key: String(json.iid),
        url: json.web_url,
      };
    },
  };
}
