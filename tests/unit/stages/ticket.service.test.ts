import { describe, expect, it } from "vitest";
import { makeTicketService } from "../../../src/stages/ticket/ticket.service";

describe("ticket service", () => {
  it("falls back to stub tickets when no provider is configured", async () => {
    const service = makeTicketService();

    const out = await service.runTicketStage({
      priority_queue: [
        { id: "finding-1", priority: "P1" },
        { id: "finding-2", priority: "P3" },
      ],
    });

    expect(out.created_tickets).toHaveLength(1);
    expect(out.created_tickets[0]?.provider).toBe("stub");
    expect(out.created_tickets[0]?.key).toBe("TICKET-finding-1");
    expect(out.ticket_failures).toHaveLength(0);
  });

  it("uses fallback provider chain and records provider failures", async () => {
    const service = makeTicketService({
      jira: {
        createIssue: async () => {
          throw new Error("jira unavailable");
        },
      },
      github: {
        createIssue: async () => ({ provider: "github", key: "101", url: "https://github.com/acme/repo/issues/101" }),
      },
      providerOrder: ["jira", "github"],
      fallbackToStub: false,
    });

    const out = await service.runTicketStage({
      priority_queue: [{ id: "finding-9", priority: "P2" }],
    });

    expect(out.created_tickets).toHaveLength(1);
    expect(out.created_tickets[0]?.provider).toBe("github");
    expect(out.created_tickets[0]?.key).toBe("101");
    expect(out.ticket_failures).toHaveLength(1);
    expect(out.ticket_failures[0]?.provider).toBe("jira");
  });

  it("supports gitlab provider when configured", async () => {
    const service = makeTicketService({
      gitlab: {
        createIssue: async () => ({ provider: "gitlab", key: "77", url: "https://gitlab.com/acme/project/-/issues/77" }),
      },
      fallbackToStub: false,
      providerOrder: ["gitlab"],
    });

    const out = await service.runTicketStage({
      priority_queue: [{ id: "finding-gitlab", priority: "P1" }],
    });

    expect(out.created_tickets).toHaveLength(1);
    expect(out.created_tickets[0]?.provider).toBe("gitlab");
    expect(out.created_tickets[0]?.key).toBe("77");
    expect(out.ticket_failures).toHaveLength(0);
  });
});
