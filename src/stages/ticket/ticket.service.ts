export function makeTicketService() {
  return {
    async runTicketStage(input: { priority_queue: any[] }) {
      const created = input.priority_queue
        .filter((item) => item.priority === "P1" || item.priority === "P2")
        .map((item) => ({
          findingId: item.id,
          provider: "stub",
          key: `TICKET-${item.id}`,
        }));

      return {
        created_tickets: created,
        ticket_failures: [],
      };
    },
  };
}
