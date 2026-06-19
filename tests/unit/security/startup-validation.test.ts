import { describe, expect, it } from "vitest";
import { loadEnv } from "../../../src/config/env.js";
import { runStartupValidation } from "../../../src/security/startup-validation.js";

function baseRawEnv(): NodeJS.ProcessEnv {
  return {
    NODE_ENV: "test",
    POSTGRES_URL: "postgres://localhost:5432/cyberguard",
    REDIS_URL: "redis://localhost:6379",
  };
}

describe("startup validation", () => {
  it("reports missing required credentials for enabled integrations", async () => {
    const env = loadEnv({
      ...baseRawEnv(),
      VALIDATE_CREDENTIALS_ON_START: "true",
      ENABLE_RECON_HIBP: "true",
    });

    const result = await runStartupValidation(env, {
      includeBinaryChecks: false,
      includeEndpointChecks: false,
    });

    expect(result.errors.some((check) => check.name === "recon:hibp")).toBe(true);
  });

  it("throws when strict validation is enabled and errors are present", async () => {
    const env = loadEnv({
      ...baseRawEnv(),
      VALIDATE_CREDENTIALS_ON_START: "true",
      ENABLE_RECON_MISP: "true",
      STRICT_STARTUP_VALIDATION: "true",
    });

    await expect(
      runStartupValidation(env, {
        includeBinaryChecks: false,
        includeEndpointChecks: false,
      }),
    ).rejects.toThrow(/startup validation/i);
  });

  it("checks binaries for worker role", async () => {
    const env = loadEnv({
      ...baseRawEnv(),
      VALIDATE_CREDENTIALS_ON_START: "true",
      ENABLE_SCAN_NUCLEI: "true",
    });

    const result = await runStartupValidation(env, {
      role: "worker",
      includeEndpointChecks: false,
      binaryProbe: (command) => command === "nuclei",
    });

    expect(result.errors).toHaveLength(0);
    expect(result.checks.some((check) => check.kind === "binary" && check.name === "scan:nuclei")).toBe(true);
  });

  it("reports endpoint connectivity failures when live checks are enabled", async () => {
    const env = loadEnv({
      ...baseRawEnv(),
      VALIDATE_LIVE_ENDPOINTS: "true",
      ZAP_BASE_URL: "http://localhost:8080",
    });

    const result = await runStartupValidation(env, {
      includeBinaryChecks: false,
      endpointProbe: async () => ({ reachable: false, error: "connection refused" }),
    });

    expect(result.errors.some((check) => check.name === "scan:zap-api")).toBe(true);
  });

  it("enforces live adapter coverage when requested", async () => {
    const env = loadEnv(baseRawEnv());
    const result = await runStartupValidation(env, {
      includeBinaryChecks: false,
      includeEndpointChecks: false,
      requireLiveAdapterCoverage: true,
    });

    expect(result.errors.some((check) => check.kind === "coverage")).toBe(true);
  });

  it("warns when sqlmap is enabled without intrusive scan consent", async () => {
    const env = loadEnv({
      ...baseRawEnv(),
      VALIDATE_CREDENTIALS_ON_START: "true",
      ENABLE_SCAN_SQLMAP: "true",
      CONSENT_INTRUSIVE_SCAN: "false",
    });

    const result = await runStartupValidation(env, {
      includeBinaryChecks: false,
      includeEndpointChecks: false,
    });

    expect(result.warnings.some((check) => check.name === "scan:sqlmap-consent")).toBe(true);
  });

  it("warns for partially configured gitlab ticket adapter", async () => {
    const env = loadEnv({
      ...baseRawEnv(),
      VALIDATE_CREDENTIALS_ON_START: "true",
      GITLAB_PROJECT_ID: "12345",
    });

    const result = await runStartupValidation(env, {
      includeBinaryChecks: false,
      includeEndpointChecks: false,
    });

    expect(result.warnings.some((check) => check.name === "ticket:gitlab")).toBe(true);
  });
});
