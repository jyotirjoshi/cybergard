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
      SHODAN_API_KEY: "shodan-key",
      NVD_API_KEY: "nvd-key",
      AUTO_BLOCK_ENABLED: "true",
      ENABLE_SCAN_ZAP: "1",
    });

    expect(env.nodeEnv).toBe("test");
    expect(env.postgresUrl).toContain("cyberguard");
    expect(env.redisUrl).toContain("redis://");
    expect(env.s3Endpoint).toBe("http://localhost:9000");
    expect(env.s3Bucket).toBe("cyberguard-assets");
    expect(env.shodanApiKey).toBe("shodan-key");
    expect(env.nvdApiKey).toBe("nvd-key");
    expect(env.autoBlockEnabled).toBe(true);
    expect(env.enableScanZap).toBe(true);
    expect(env.migrateOnStart).toBe(false);
  });

  it("defaults NODE_ENV to development when missing", () => {
    const env = loadEnv({
      POSTGRES_URL: "postgres://localhost:5432/cyberguard",
      REDIS_URL: "redis://localhost:6379",
    });

    expect(env.nodeEnv).toBe("development");
    expect(env.autoBlockEnabled).toBe(false);
    expect(env.migrateOnStart).toBe(false);
    expect(env.consentIntrusiveScan).toBe(false);
    expect(env.enableDiscoverNmap).toBe(false);
    expect(env.enableDiscoverSubfinder).toBe(false);
    expect(env.enableDiscoverAmass).toBe(false);
    expect(env.enableDiscoverDnsrecon).toBe(false);
    expect(env.enableDiscoverTheharvester).toBe(false);
    expect(env.enableReconUrlhaus).toBe(false);
    expect(env.enableScanZap).toBe(false);
    expect(env.enableScanNuclei).toBe(false);
    expect(env.enableScanTrivy).toBe(false);
    expect(env.enableScanSemgrep).toBe(false);
  });

  it("parses truthy and falsy boolean flag variants", () => {
    const env = loadEnv({
      NODE_ENV: "test",
      POSTGRES_URL: "postgres://localhost:5432/cyberguard",
      REDIS_URL: "redis://localhost:6379",
      AUTO_BLOCK_ENABLED: "yes",
      CONSENT_INTRUSIVE_SCAN: "on",
      ENABLE_DISCOVER_NMAP: "1",
      ENABLE_DISCOVER_SUBFINDER: "true",
      ENABLE_DISCOVER_AMASS: "on",
      ENABLE_DISCOVER_DNSRECON: "yes",
      ENABLE_DISCOVER_THEHARVESTER: "false",
      ENABLE_RECON_URLHAUS: "no",
      ENABLE_SCAN_ZAP: "off",
      ENABLE_SCAN_NUCLEI: "false",
      ENABLE_SCAN_TRIVY: "0",
      ENABLE_SCAN_SEMGREP: "TRUE",
      MIGRATE_ON_START: "yes",
    });

    expect(env.autoBlockEnabled).toBe(true);
    expect(env.migrateOnStart).toBe(true);
    expect(env.consentIntrusiveScan).toBe(true);
    expect(env.enableDiscoverNmap).toBe(true);
    expect(env.enableDiscoverSubfinder).toBe(true);
    expect(env.enableDiscoverAmass).toBe(true);
    expect(env.enableDiscoverDnsrecon).toBe(true);
    expect(env.enableDiscoverTheharvester).toBe(false);
    expect(env.enableReconUrlhaus).toBe(false);
    expect(env.enableScanZap).toBe(false);
    expect(env.enableScanNuclei).toBe(false);
    expect(env.enableScanTrivy).toBe(false);
    expect(env.enableScanSemgrep).toBe(true);
  });

  it("throws when boolean flags have invalid values", () => {
    expect(() =>
      loadEnv({
        NODE_ENV: "test",
        POSTGRES_URL: "postgres://localhost:5432/cyberguard",
        REDIS_URL: "redis://localhost:6379",
        AUTO_BLOCK_ENABLED: "maybe",
      }),
    ).toThrow();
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
