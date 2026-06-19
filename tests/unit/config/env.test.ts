import { describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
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
      GITLAB_PROJECT_ID: "123",
      GITLAB_TOKEN: "gitlab-token",
      TEAMS_WEBHOOK_URL: "https://teams.example.com/webhook",
      SPLUNK_HEC_URL: "https://splunk.example.com/services/collector/event",
      SPLUNK_HEC_TOKEN: "splunk-token",
      SENTINEL_ENDPOINT: "https://sentinel.example.com/ingest",
      SENTINEL_AUTH_TOKEN: "sentinel-token",
      PROMETHEUS_PUSHGATEWAY_URL: "https://pushgateway.example.com",
      GRAFANA_BASE_URL: "https://grafana.example.com",
      GRAFANA_API_TOKEN: "grafana-token",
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
    expect(env.gitlabProjectId).toBe("123");
    expect(env.gitlabToken).toBe("gitlab-token");
    expect(env.teamsWebhookUrl).toBe("https://teams.example.com/webhook");
    expect(env.splunkHecUrl).toContain("splunk.example.com");
    expect(env.sentinelEndpoint).toContain("sentinel.example.com");
    expect(env.prometheusPushgatewayUrl).toContain("pushgateway.example.com");
    expect(env.grafanaBaseUrl).toContain("grafana.example.com");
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
    expect(env.validateCredentialsOnStart).toBe(false);
    expect(env.strictStartupValidation).toBe(false);
    expect(env.validateLiveEndpoints).toBe(false);
    expect(env.enableMetricsEndpoint).toBe(false);
    expect(env.enableDiscoverNmap).toBe(false);
    expect(env.enableDiscoverSubfinder).toBe(false);
    expect(env.enableDiscoverAmass).toBe(false);
    expect(env.enableDiscoverDnsrecon).toBe(false);
    expect(env.enableDiscoverTheharvester).toBe(false);
    expect(env.enableReconUrlhaus).toBe(false);
    expect(env.enableReconPhishtank).toBe(false);
    expect(env.enableReconHibp).toBe(false);
    expect(env.enableReconMalwarebazaar).toBe(false);
    expect(env.enableReconMisp).toBe(false);
    expect(env.enableScanZap).toBe(false);
    expect(env.enableScanNuclei).toBe(false);
    expect(env.enableScanTrivy).toBe(false);
    expect(env.enableScanSemgrep).toBe(false);
    expect(env.enableScanNikto).toBe(false);
    expect(env.enableScanGobuster).toBe(false);
    expect(env.enableScanFfuf).toBe(false);
    expect(env.enableScanSqlmap).toBe(false);
    expect(env.enableScanWpscan).toBe(false);
    expect(env.enableScanBandit).toBe(false);
    expect(env.enableScanCheckov).toBe(false);
    expect(env.enableScanEslintSecurity).toBe(false);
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
      ENABLE_RECON_PHISHTANK: "true",
      ENABLE_RECON_HIBP: "1",
      ENABLE_RECON_MALWAREBAZAAR: "yes",
      ENABLE_RECON_MISP: "on",
      ENABLE_SCAN_ZAP: "off",
      ENABLE_SCAN_NUCLEI: "false",
      ENABLE_SCAN_TRIVY: "0",
      ENABLE_SCAN_SEMGREP: "TRUE",
      ENABLE_SCAN_NIKTO: "on",
      ENABLE_SCAN_GOBUSTER: "yes",
      ENABLE_SCAN_FFUF: "1",
      ENABLE_SCAN_SQLMAP: "true",
      ENABLE_SCAN_WPSCAN: "on",
      ENABLE_SCAN_BANDIT: "yes",
      ENABLE_SCAN_CHECKOV: "1",
      ENABLE_SCAN_ESLINT_SECURITY: "true",
      VALIDATE_CREDENTIALS_ON_START: "yes",
      STRICT_STARTUP_VALIDATION: "on",
      VALIDATE_LIVE_ENDPOINTS: "1",
      ENABLE_METRICS_ENDPOINT: "true",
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
    expect(env.enableReconPhishtank).toBe(true);
    expect(env.enableReconHibp).toBe(true);
    expect(env.enableReconMalwarebazaar).toBe(true);
    expect(env.enableReconMisp).toBe(true);
    expect(env.enableScanZap).toBe(false);
    expect(env.enableScanNuclei).toBe(false);
    expect(env.enableScanTrivy).toBe(false);
    expect(env.enableScanSemgrep).toBe(true);
    expect(env.enableScanNikto).toBe(true);
    expect(env.enableScanGobuster).toBe(true);
    expect(env.enableScanFfuf).toBe(true);
    expect(env.enableScanSqlmap).toBe(true);
    expect(env.enableScanWpscan).toBe(true);
    expect(env.enableScanBandit).toBe(true);
    expect(env.enableScanCheckov).toBe(true);
    expect(env.enableScanEslintSecurity).toBe(true);
    expect(env.validateCredentialsOnStart).toBe(true);
    expect(env.strictStartupValidation).toBe(true);
    expect(env.validateLiveEndpoints).toBe(true);
    expect(env.enableMetricsEndpoint).toBe(true);
  });

  it("hydrates secrets from *_FILE env vars", () => {
    const tmpDir = mkdtempSync(join(tmpdir(), "cyberguard-env-"));
    const secretPath = join(tmpDir, "otx.key");
    writeFileSync(secretPath, "otx-file-key\n", "utf8");

    try {
      const env = loadEnv({
        NODE_ENV: "test",
        POSTGRES_URL: "postgres://localhost:5432/cyberguard",
        REDIS_URL: "redis://localhost:6379",
        OTX_API_KEY_FILE: secretPath,
      });

      expect(env.otxApiKey).toBe("otx-file-key");
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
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
