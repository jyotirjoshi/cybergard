import { describe, expect, it } from "vitest";
import { loadEnv } from "../../../src/config/env";

describe("loadEnv", () => {
  it("parses required runtime settings", () => {
    const env = loadEnv({
      NODE_ENV: "test",
      POSTGRES_URL: "postgres://localhost:5432/cyberguard",
      REDIS_URL: "redis://localhost:6379",
      S3_ENDPOINT: "http://localhost:9000",
      S3_BUCKET: "cyberguard-assets",
    });

    expect(env.nodeEnv).toBe("test");
    expect(env.postgresUrl).toContain("cyberguard");
    expect(env.redisUrl).toContain("redis://");
    expect(env.s3Endpoint).toBe("http://localhost:9000");
    expect(env.s3Bucket).toBe("cyberguard-assets");
  });

  it("defaults NODE_ENV to development when missing", () => {
    const env = loadEnv({
      POSTGRES_URL: "postgres://localhost:5432/cyberguard",
      REDIS_URL: "redis://localhost:6379",
    });

    expect(env.nodeEnv).toBe("development");
  });

  it("throws for invalid NODE_ENV", () => {
    expect(() =>
      loadEnv({
        NODE_ENV: "staging",
        POSTGRES_URL: "postgres://localhost:5432/cyberguard",
        REDIS_URL: "redis://localhost:6379",
      }),
    ).toThrow();
  });

  it("throws when POSTGRES_URL is missing", () => {
    expect(() =>
      loadEnv({
        NODE_ENV: "test",
        REDIS_URL: "redis://localhost:6379",
      }),
    ).toThrow();
  });
});
