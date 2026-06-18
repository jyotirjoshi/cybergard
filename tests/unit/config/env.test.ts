import { describe, expect, it } from "vitest";
import { loadEnv } from "../../../src/config/env";

describe("loadEnv", () => {
  it("parses required runtime settings", () => {
    const env = loadEnv({
      NODE_ENV: "test",
      POSTGRES_URL: "postgres://localhost:5432/cyberguard",
      REDIS_URL: "redis://localhost:6379",
    });

    expect(env.nodeEnv).toBe("test");
    expect(env.postgresUrl).toContain("cyberguard");
    expect(env.redisUrl).toContain("redis://");
  });
});
