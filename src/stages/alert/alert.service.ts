export function makeAlertService() {
  return {
    async runAlertStage(input: { created_tickets: any[] }) {
      return {
        alert_dispatches: input.created_tickets.map((ticket) => ({
          ticketKey: ticket.key,
          channel: "stub-alert",
        })),
        unacked_critical: [],
      };
    },
  };
}
