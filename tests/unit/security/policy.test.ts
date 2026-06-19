import { describe, expect, it } from "vitest";
import { allowAutoBlock } from "../../../src/security/policy";

describe("tenant policy", () => {
  it("allows auto-block only when explicitly enabled", () => {
    expect(allowAutoBlock({ autoBlockEnabled: true, consentIntrusiveScan: false })).toBe(true);
    expect(allowAutoBlock({ autoBlockEnabled: false, consentIntrusiveScan: true })).toBe(false);
  });
});
