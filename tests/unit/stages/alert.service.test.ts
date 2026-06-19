import { describe, expect, it } from "vitest";
import { makeAlertService } from "../../../src/stages/alert/alert.service";

describe("alert service", () => {
  it("uses stub dispatch when channels are not configured", async () => {
    const service = makeAlertService();

    const out = await service.runAlertStage({
      created_tickets: [{ key: "TICKET-1", priority: "P2" }],
    });

    expect(out.alert_dispatches).toEqual([
      { ticketKey: "TICKET-1", channel: "stub-alert", status: "sent" },
    ]);
    expect(out.unacked_critical).toEqual([]);
  });

  it("flags critical ticket as unacked when all configured channels fail", async () => {
    const service = makeAlertService({
      slack: {
        sendAlert: async () => {
          throw new Error("slack down");
        },
      },
      fallbackToStub: false,
    });

    const out = await service.runAlertStage({
      created_tickets: [{ key: "TICKET-2", priority: "P1" }],
    });

    expect(out.alert_dispatches).toHaveLength(1);
    expect(out.alert_dispatches[0]?.channel).toBe("slack");
    expect(out.alert_dispatches[0]?.status).toBe("failed");
    expect(out.unacked_critical).toEqual([
      { ticketKey: "TICKET-2", reason: "no channel acknowledged critical alert" },
    ]);
  });

  it("supports teams channel dispatch", async () => {
    const service = makeAlertService({
      teams: {
        sendAlert: async () => ({ channel: "teams", status: "sent" }),
      },
      fallbackToStub: false,
    });

    const out = await service.runAlertStage({
      created_tickets: [{ key: "TICKET-TEAMS", priority: "P2" }],
    });

    expect(out.alert_dispatches).toEqual([
      { ticketKey: "TICKET-TEAMS", channel: "teams", status: "sent", id: undefined },
    ]);
    expect(out.unacked_critical).toEqual([]);
  });
});
