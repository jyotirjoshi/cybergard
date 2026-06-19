type TicketPriority = "P1" | "P2" | "P3" | "P4";
type ProviderName = "jira" | "github" | "gitlab" | "freshdesk";

type TicketCandidate = {
  id?: string;
  priority?: string;
  title?: string;
  summary?: string;
  description?: string;
  vulnKey?: string;
  assetId?: string;
};

type TicketAdapterInput = {
  title: string;
  body: string;
  priority: TicketPriority;
  labels: string[];
};

type TicketAdapterResult = {
  provider: string;
  key: string;
  url?: string;
};

type TicketAdapter = {
  createIssue: (input: TicketAdapterInput) => Promise<TicketAdapterResult>;
};

type TicketServiceDeps = {
  jira?: TicketAdapter;
  github?: TicketAdapter;
  gitlab?: TicketAdapter;
  freshdesk?: TicketAdapter;
  providerOrder?: ProviderName[];
  fallbackToStub?: boolean;
};

type TicketFailure = {
  findingId: string;
  provider: string;
  reason: string;
};

function normalizePriority(value: string | undefined): TicketPriority | null {
  if (value === "P1" || value === "P2" || value === "P3" || value === "P4") {
    return value;
  }
  return null;
}

function resolveProviders(deps: TicketServiceDeps): Array<{ name: ProviderName; adapter: TicketAdapter }> {
  const ordered = deps.providerOrder ?? ["jira", "github", "gitlab", "freshdesk"];
  const providers: Array<{ name: ProviderName; adapter: TicketAdapter }> = [];

  for (const name of ordered) {
    if (name === "jira" && deps.jira) {
      providers.push({ name, adapter: deps.jira });
    }
    if (name === "github" && deps.github) {
      providers.push({ name, adapter: deps.github });
    }
    if (name === "gitlab" && deps.gitlab) {
      providers.push({ name, adapter: deps.gitlab });
    }
    if (name === "freshdesk" && deps.freshdesk) {
      providers.push({ name, adapter: deps.freshdesk });
    }
  }

  return providers;
}

function buildTicketTitle(item: TicketCandidate, findingId: string): string {
  return item.title ?? item.summary ?? `Security finding ${findingId}`;
}

function buildTicketBody(item: TicketCandidate, findingId: string): string {
  const parts = [
    item.description ? `Description: ${item.description}` : undefined,
    item.vulnKey ? `Vulnerability: ${item.vulnKey}` : undefined,
    item.assetId ? `Asset: ${item.assetId}` : undefined,
    `Finding ID: ${findingId}`,
  ].filter(Boolean);
  return parts.join("\n");
}

export function makeTicketService(deps: TicketServiceDeps = {}) {
  const fallbackToStub = deps.fallbackToStub ?? true;

  return {
    async runTicketStage(input: { priority_queue: TicketCandidate[] }) {
      const providers = resolveProviders(deps);
      const created: Array<{
        findingId: string;
        priority: TicketPriority;
        provider: string;
        key: string;
        url?: string;
      }> = [];
      const failures: TicketFailure[] = [];

      const candidates = input.priority_queue.filter((item) => {
        const priority = normalizePriority(item.priority);
        return priority === "P1" || priority === "P2";
      });

      for (const item of candidates) {
        const findingId = item.id ?? `finding-${created.length + failures.length + 1}`;
        const priority = normalizePriority(item.priority) ?? "P2";
        const adapterInput: TicketAdapterInput = {
          title: buildTicketTitle(item, findingId),
          body: buildTicketBody(item, findingId),
          priority,
          labels: ["security", "cyberguard", priority.toLowerCase()],
        };

        let createdViaProvider = false;
        for (const provider of providers) {
          try {
            const result = await provider.adapter.createIssue(adapterInput);
            created.push({
              findingId,
              priority,
              provider: result.provider || provider.name,
              key: result.key,
              url: result.url,
            });
            createdViaProvider = true;
            break;
          } catch (error) {
            failures.push({
              findingId,
              provider: provider.name,
              reason: error instanceof Error ? error.message : String(error),
            });
          }
        }

        if (!createdViaProvider && fallbackToStub) {
          created.push({
            findingId,
            priority,
            provider: "stub",
            key: `TICKET-${findingId}`,
          });
        }

        if (!createdViaProvider && !fallbackToStub) {
          failures.push({
            findingId,
            provider: "none",
            reason: "no ticket provider could create issue",
          });
        }
      }

      return {
        created_tickets: created,
        ticket_failures: failures,
      };
    },
  };
}
