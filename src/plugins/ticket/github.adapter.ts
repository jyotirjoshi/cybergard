import { request } from "undici";

type TicketPriority = "P1" | "P2" | "P3" | "P4";

export type GithubIssueInput = {
  title: string;
  body: string;
  priority?: TicketPriority;
  labels?: string[];
};

export type GithubAdapterConfig = {
  owner: string;
  repo: string;
  token: string;
  apiBaseUrl?: string;
};

export type GithubIssueResult = {
  provider: "github";
  key: string;
  url: string;
};

function getApiBaseUrl(apiBaseUrl?: string): string {
  return (apiBaseUrl ?? "https://api.github.com").replace(/\/+$/, "");
}

function defaultLabels(priority?: TicketPriority): string[] {
  const labels = ["security", "cyberguard"];
  if (priority) {
    labels.push(priority.toLowerCase());
  }
  return labels;
}

export function makeGithubAdapter(config: GithubAdapterConfig) {
  const apiBaseUrl = getApiBaseUrl(config.apiBaseUrl);

  return {
    async createIssue(input: GithubIssueInput): Promise<GithubIssueResult> {
      const { statusCode, body } = await request(
        `${apiBaseUrl}/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/issues`,
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${config.token}`,
            accept: "application/vnd.github+json",
            "content-type": "application/json",
            "user-agent": "cyberguard-automation",
          },
          body: JSON.stringify({
            title: input.title,
            body: input.body,
            labels: input.labels ?? defaultLabels(input.priority),
          }),
        },
      );

      if (statusCode >= 400) {
        const detail = await body.text();
        throw new Error(`github issue creation failed (${statusCode}): ${detail}`);
      }

      const json = (await body.json()) as { number?: number; html_url?: string };
      if (!json.number || !json.html_url) {
        throw new Error("github issue creation failed: missing issue fields in response");
      }

      return {
        provider: "github",
        key: String(json.number),
        url: json.html_url,
      };
    },
  };
}
