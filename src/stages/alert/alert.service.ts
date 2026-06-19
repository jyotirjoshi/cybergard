type TicketPriority = "P1" | "P2" | "P3" | "P4";
type AlertSeverity = "critical" | "high" | "medium" | "low";
type AlertChannelName = "slack" | "pagerduty" | "email" | "whatsapp" | "teams" | "splunk" | "sentinel" | "prometheus";

type CreatedTicket = {
  key?: string;
  provider?: string;
  findingId?: string;
  priority?: string;
  url?: string;
};

type AlertPayload = {
  title: string;
  body: string;
  severity: AlertSeverity;
  tags?: string[];
};

type AlertAdapter = {
  sendAlert: (payload: AlertPayload) => Promise<{ channel: string; status: string; id?: string }>;
};

type AlertServiceDeps = {
  slack?: AlertAdapter;
  pagerduty?: AlertAdapter;
  email?: AlertAdapter;
  whatsapp?: AlertAdapter;
  teams?: AlertAdapter;
  splunk?: AlertAdapter;
  sentinel?: AlertAdapter;
  prometheus?: AlertAdapter;
  fallbackToStub?: boolean;
};

function normalizePriority(value: string | undefined): TicketPriority | null {
  if (value === "P1" || value === "P2" || value === "P3" || value === "P4") {
    return value;
  }
  return null;
}

function toSeverity(priority: TicketPriority | null): AlertSeverity {
  if (priority === "P1") return "critical";
  if (priority === "P2") return "high";
  if (priority === "P3") return "medium";
  return "low";
}

function resolveChannels(deps: AlertServiceDeps): Array<{ name: AlertChannelName; adapter: AlertAdapter }> {
  const channels: Array<{ name: AlertChannelName; adapter: AlertAdapter }> = [];
  if (deps.slack) channels.push({ name: "slack", adapter: deps.slack });
  if (deps.pagerduty) channels.push({ name: "pagerduty", adapter: deps.pagerduty });
  if (deps.email) channels.push({ name: "email", adapter: deps.email });
  if (deps.whatsapp) channels.push({ name: "whatsapp", adapter: deps.whatsapp });
  if (deps.teams) channels.push({ name: "teams", adapter: deps.teams });
  if (deps.splunk) channels.push({ name: "splunk", adapter: deps.splunk });
  if (deps.sentinel) channels.push({ name: "sentinel", adapter: deps.sentinel });
  if (deps.prometheus) channels.push({ name: "prometheus", adapter: deps.prometheus });
  return channels;
}

export function makeAlertService(deps: AlertServiceDeps = {}) {
  const fallbackToStub = deps.fallbackToStub ?? true;

  return {
    async runAlertStage(input: { created_tickets: CreatedTicket[] }) {
      const channels = resolveChannels(deps);
      const alertDispatches: Array<{
        ticketKey: string;
        channel: string;
        status: "sent" | "failed";
        id?: string;
        error?: string;
      }> = [];
      const unackedCritical: Array<{ ticketKey: string; reason: string }> = [];

      for (const ticket of input.created_tickets) {
        const ticketKey = ticket.key ?? `ticket-${ticket.findingId ?? "unknown"}`;
        const priority = normalizePriority(ticket.priority);
        const payload: AlertPayload = {
          title: `Security ticket ${ticketKey}`,
          body: `Provider: ${ticket.provider ?? "unknown"}${ticket.url ? `\nURL: ${ticket.url}` : ""}`,
          severity: toSeverity(priority),
          tags: ["security", "cyberguard", priority?.toLowerCase() ?? "p4"],
        };

        let sentCount = 0;
        if (channels.length === 0 && fallbackToStub) {
          alertDispatches.push({ ticketKey, channel: "stub-alert", status: "sent" });
          sentCount += 1;
        } else {
          for (const channel of channels) {
            try {
              const result = await channel.adapter.sendAlert(payload);
              alertDispatches.push({
                ticketKey,
                channel: result.channel || channel.name,
                status: "sent",
                id: result.id,
              });
              sentCount += 1;
            } catch (error) {
              alertDispatches.push({
                ticketKey,
                channel: channel.name,
                status: "failed",
                error: error instanceof Error ? error.message : String(error),
              });
            }
          }
        }

        if (priority === "P1" && sentCount === 0) {
          unackedCritical.push({
            ticketKey,
            reason: "no channel acknowledged critical alert",
          });
        }
      }

      return {
        alert_dispatches: alertDispatches,
        unacked_critical: unackedCritical,
      };
    },
  };
}
