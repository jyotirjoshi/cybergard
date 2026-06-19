import { describe, expect, it } from "vitest";
import { computePriority } from "../../../src/stages/prioritize/prioritize.service";

describe("priority scoring", () => {
  it("classifies critical exploitable finding on critical asset as P1", () => {
    expect(computePriority(9.8, true, "critical")).toBe("P1");
  });
});
