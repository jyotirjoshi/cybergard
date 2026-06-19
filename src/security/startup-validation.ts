import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { request } from "undici";
import type { AppEnv } from "../config/env.js";

type ValidationKind = "credential" | "binary" | "endpoint" | "coverage";
type ValidationSeverity = "ok" | "warning" | "error";

export type StartupValidationCheck = {
  kind: ValidationKind;
  name: string;
  severity: ValidationSeverity;
  detail: string;
};

export type StartupValidationResult = {
  checks: StartupValidationCheck[];
  errors: StartupValidationCheck[];
  warnings: StartupValidationCheck[];
};

export type StartupValidationRole = "api" | "worker" | "scheduler" | "smoke";

type BinaryProbe = (command: string) => boolean;
type EndpointProbe = (url: string, timeoutMs: number) => Promise<{ reachable: boolean; statusCode?: number; error?: string }>;

export type StartupValidationOptions = {
  role?: StartupValidationRole;
  includeBinaryChecks?: boolean;
  includeEndpointChecks?: boolean;
  requireLiveAdapterCoverage?: boolean;
  failOnError?: boolean;
  timeoutMs?: number;
  binaryProbe?: BinaryProbe;
  endpointProbe?: EndpointProbe;
};

function hasValue(value: string | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function defaultBinaryProbe(command: string): boolean {
  const lookupCommand = process.platform === "win32" ? "where" : "which";
  const lookup = spawnSync(lookupCommand, [command], { stdio: "ignore" });
  return lookup.status === 0;
}

async function defaultEndpointProbe(
  url: string,
  timeoutMs: number,
): Promise<{ reachable: boolean; statusCode?: number; error?: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const { statusCode, body } = await request(url, {
      method: "GET",
      signal: controller.signal,
      headers: { "user-agent": "cyberguard-startup-validator" },
    });
    await body.text();
    return { reachable: statusCode < 500, statusCode };
  } catch (error) {
    return {
      reachable: false,
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    clearTimeout(timeout);
  }
}

function buildCredentialChecks(env: AppEnv): StartupValidationCheck[] {
  const checks: StartupValidationCheck[] = [];

  if (env.enableScanZap && !hasValue(env.zapBaseUrl)) {
    checks.push({
      kind: "credential",
      name: "scan:zap",
      severity: "error",
      detail: "ENABLE_SCAN_ZAP=true requires ZAP_BASE_URL.",
    });
  }

  if ((env.enableScanGobuster || env.enableScanFfuf) && !hasValue(env.scanWordlistPath)) {
    checks.push({
      kind: "credential",
      name: "scan:wordlist",
      severity: "error",
      detail: "ENABLE_SCAN_GOBUSTER/ENABLE_SCAN_FFUF require SCAN_WORDLIST_PATH.",
    });
  }

  if (env.enableScanSqlmap && !env.consentIntrusiveScan) {
    checks.push({
      kind: "credential",
      name: "scan:sqlmap-consent",
      severity: "warning",
      detail: "ENABLE_SCAN_SQLMAP=true but CONSENT_INTRUSIVE_SCAN=false; SQLMap execution is gated off.",
    });
  }

  if (hasValue(env.scanWordlistPath) && !existsSync(env.scanWordlistPath as string)) {
    checks.push({
      kind: "credential",
      name: "scan:wordlist-path",
      severity: "error",
      detail: `SCAN_WORDLIST_PATH does not exist: ${env.scanWordlistPath}`,
    });
  }

  if (env.enableReconHibp && !hasValue(env.hibpApiKey)) {
    checks.push({
      kind: "credential",
      name: "recon:hibp",
      severity: "error",
      detail: "ENABLE_RECON_HIBP=true requires HIBP_API_KEY.",
    });
  }

  if (env.enableReconMisp && (!hasValue(env.mispBaseUrl) || !hasValue(env.mispApiKey))) {
    checks.push({
      kind: "credential",
      name: "recon:misp",
      severity: "error",
      detail: "ENABLE_RECON_MISP=true requires MISP_BASE_URL and MISP_API_KEY.",
    });
  }

  const jiraFields = [env.jiraBaseUrl, env.jiraEmail, env.jiraApiToken, env.jiraProjectKey].filter(hasValue).length;
  if (jiraFields > 0 && jiraFields < 4) {
    checks.push({
      kind: "credential",
      name: "ticket:jira",
      severity: "warning",
      detail: "Jira adapter is partially configured. Set JIRA_BASE_URL, JIRA_EMAIL, JIRA_API_TOKEN, JIRA_PROJECT_KEY.",
    });
  }

  const githubFields = [env.githubOwner, env.githubRepo, env.githubToken].filter(hasValue).length;
  if (githubFields > 0 && githubFields < 3) {
    checks.push({
      kind: "credential",
      name: "ticket:github",
      severity: "warning",
      detail: "GitHub adapter is partially configured. Set GITHUB_OWNER, GITHUB_REPO, GITHUB_TOKEN.",
    });
  }

  const gitlabFields = [env.gitlabProjectId, env.gitlabToken].filter(hasValue).length;
  if (gitlabFields > 0 && gitlabFields < 2) {
    checks.push({
      kind: "credential",
      name: "ticket:gitlab",
      severity: "warning",
      detail: "GitLab adapter is partially configured. Set GITLAB_PROJECT_ID and GITLAB_TOKEN.",
    });
  }

  const freshdeskFields = [env.freshdeskBaseUrl, env.freshdeskApiKey, env.freshdeskRequesterEmail].filter(hasValue).length;
  if (freshdeskFields > 0 && freshdeskFields < 3) {
    checks.push({
      kind: "credential",
      name: "ticket:freshdesk",
      severity: "warning",
      detail: "Freshdesk adapter is partially configured. Set FRESHDESK_BASE_URL, FRESHDESK_API_KEY, FRESHDESK_REQUESTER_EMAIL.",
    });
  }

  const whatsappFields = [env.whatsappPhoneNumberId, env.whatsappAccessToken, env.whatsappTo].filter(hasValue).length;
  if (whatsappFields > 0 && whatsappFields < 3) {
    checks.push({
      kind: "credential",
      name: "alert:whatsapp",
      severity: "warning",
      detail: "WhatsApp adapter is partially configured. Set WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_ACCESS_TOKEN, WHATSAPP_TO.",
    });
  }

  const slackWebhookConfigured = hasValue(env.slackWebhookUrl);
  const slackBotConfigured = hasValue(env.slackBotToken) && hasValue(env.slackChannel);
  if (
    (hasValue(env.slackBotToken) || hasValue(env.slackChannel) || hasValue(env.slackWebhookUrl)) &&
    !slackWebhookConfigured &&
    !slackBotConfigured
  ) {
    checks.push({
      kind: "credential",
      name: "alert:slack",
      severity: "warning",
      detail: "Slack adapter requires SLACK_WEBHOOK_URL or both SLACK_BOT_TOKEN and SLACK_CHANNEL.",
    });
  }

  const emailFields = [env.alertEmailEndpoint, env.alertEmailTo].filter(hasValue).length;
  if (emailFields > 0 && emailFields < 2) {
    checks.push({
      kind: "credential",
      name: "alert:email",
      severity: "warning",
      detail: "Email adapter requires ALERT_EMAIL_ENDPOINT and ALERT_EMAIL_TO.",
    });
  }

  const splunkFields = [env.splunkHecUrl, env.splunkHecToken].filter(hasValue).length;
  if (splunkFields > 0 && splunkFields < 2) {
    checks.push({
      kind: "credential",
      name: "alert:splunk",
      severity: "warning",
      detail: "Splunk adapter requires SPLUNK_HEC_URL and SPLUNK_HEC_TOKEN.",
    });
  }

  const sentinelFields = [env.sentinelEndpoint, env.sentinelAuthToken].filter(hasValue).length;
  if (sentinelFields > 0 && sentinelFields < 2) {
    checks.push({
      kind: "credential",
      name: "alert:sentinel",
      severity: "warning",
      detail: "Sentinel adapter requires SENTINEL_ENDPOINT and SENTINEL_AUTH_TOKEN.",
    });
  }

  const grafanaFields = [env.grafanaBaseUrl, env.grafanaApiToken].filter(hasValue).length;
  if (grafanaFields > 0 && grafanaFields < 2) {
    checks.push({
      kind: "credential",
      name: "report:grafana",
      severity: "warning",
      detail: "Grafana adapter requires GRAFANA_BASE_URL and GRAFANA_API_TOKEN.",
    });
  }

  const wazuhFields = [env.wazuhBaseUrl, env.wazuhAuthToken].filter(hasValue).length;
  if (wazuhFields > 0 && wazuhFields < 2) {
    checks.push({
      kind: "credential",
      name: "respond:wazuh",
      severity: "warning",
      detail: "Wazuh adapter requires WAZUH_BASE_URL and WAZUH_AUTH_TOKEN.",
    });
  }

  return checks;
}

function buildBinaryChecks(env: AppEnv, binaryProbe: BinaryProbe): StartupValidationCheck[] {
  const checks: StartupValidationCheck[] = [];
  const binaryRules: Array<{ enabled: boolean; command: string; name: string }> = [
    { enabled: env.enableDiscoverNmap, command: "nmap", name: "discover:nmap" },
    { enabled: env.enableDiscoverSubfinder, command: "subfinder", name: "discover:subfinder" },
    { enabled: env.enableDiscoverAmass, command: "amass", name: "discover:amass" },
    { enabled: env.enableDiscoverDnsrecon, command: "dnsrecon", name: "discover:dnsrecon" },
    { enabled: env.enableDiscoverTheharvester, command: "theHarvester", name: "discover:theharvester" },
    { enabled: env.enableScanNuclei, command: "nuclei", name: "scan:nuclei" },
    { enabled: env.enableScanTrivy, command: "trivy", name: "scan:trivy" },
    { enabled: env.enableScanSemgrep, command: "semgrep", name: "scan:semgrep" },
    { enabled: env.enableScanNikto, command: "nikto", name: "scan:nikto" },
    { enabled: env.enableScanGobuster, command: "gobuster", name: "scan:gobuster" },
    { enabled: env.enableScanFfuf, command: "ffuf", name: "scan:ffuf" },
    { enabled: env.enableScanSqlmap, command: "sqlmap", name: "scan:sqlmap" },
    { enabled: env.enableScanWpscan, command: "wpscan", name: "scan:wpscan" },
    { enabled: env.enableScanBandit, command: "bandit", name: "scan:bandit" },
    { enabled: env.enableScanCheckov, command: "checkov", name: "scan:checkov" },
    { enabled: env.enableScanEslintSecurity, command: "eslint", name: "scan:eslint-security" },
  ];

  for (const rule of binaryRules) {
    if (!rule.enabled) {
      continue;
    }

    const available = binaryProbe(rule.command);
    checks.push({
      kind: "binary",
      name: rule.name,
      severity: available ? "ok" : "error",
      detail: available ? `Binary '${rule.command}' found.` : `Binary '${rule.command}' not found in PATH.`,
    });
  }

  return checks;
}

function buildEndpointTargets(env: AppEnv): Array<{ name: string; url: string }> {
  const endpoints: Array<{ name: string; url: string }> = [];

  if (hasValue(env.zapBaseUrl)) endpoints.push({ name: "scan:zap-api", url: env.zapBaseUrl as string });
  if (hasValue(env.jiraBaseUrl)) endpoints.push({ name: "ticket:jira", url: env.jiraBaseUrl as string });
  if (hasValue(env.gitlabBaseUrl)) endpoints.push({ name: "ticket:gitlab", url: env.gitlabBaseUrl as string });
  if (hasValue(env.freshdeskBaseUrl)) endpoints.push({ name: "ticket:freshdesk", url: env.freshdeskBaseUrl as string });
  if (hasValue(env.slackApiBaseUrl)) endpoints.push({ name: "alert:slack", url: env.slackApiBaseUrl as string });
  if (hasValue(env.teamsWebhookUrl)) endpoints.push({ name: "alert:teams", url: env.teamsWebhookUrl as string });
  if (hasValue(env.splunkHecUrl)) endpoints.push({ name: "alert:splunk", url: env.splunkHecUrl as string });
  if (hasValue(env.sentinelEndpoint)) endpoints.push({ name: "alert:sentinel", url: env.sentinelEndpoint as string });
  if (hasValue(env.prometheusPushgatewayUrl)) {
    endpoints.push({ name: "alert:prometheus", url: env.prometheusPushgatewayUrl as string });
  }
  if (hasValue(env.pagerdutyApiBaseUrl)) endpoints.push({ name: "alert:pagerduty", url: env.pagerdutyApiBaseUrl as string });
  if (hasValue(env.alertEmailEndpoint)) endpoints.push({ name: "alert:email", url: env.alertEmailEndpoint as string });
  if (hasValue(env.wazuhBaseUrl)) endpoints.push({ name: "respond:wazuh", url: env.wazuhBaseUrl as string });
  if (hasValue(env.firewallBaseUrl)) endpoints.push({ name: "respond:firewall", url: env.firewallBaseUrl as string });
  if (hasValue(env.securityReportEndpoint)) endpoints.push({ name: "report:generator", url: env.securityReportEndpoint as string });
  if (hasValue(env.grafanaBaseUrl)) endpoints.push({ name: "report:grafana", url: env.grafanaBaseUrl as string });
  if (hasValue(env.certinEndpoint)) endpoints.push({ name: "comply:certin", url: env.certinEndpoint as string });
  if (hasValue(env.trainingPipelineEndpoint)) {
    endpoints.push({ name: "learn:training-pipeline", url: env.trainingPipelineEndpoint as string });
  }

  if (hasValue(env.shodanApiKey)) endpoints.push({ name: "discover:shodan", url: "https://api.shodan.io" });
  if (hasValue(env.otxApiKey)) endpoints.push({ name: "recon:otx", url: "https://otx.alienvault.com" });
  if (hasValue(env.abuseipdbApiKey)) endpoints.push({ name: "recon:abuseipdb", url: "https://api.abuseipdb.com" });
  if (hasValue(env.virustotalApiKey)) endpoints.push({ name: "recon:virustotal", url: "https://www.virustotal.com" });
  if (env.enableReconUrlhaus) endpoints.push({ name: "recon:urlhaus", url: "https://urlhaus-api.abuse.ch" });
  if (env.enableReconPhishtank) endpoints.push({ name: "recon:phishtank", url: "https://checkurl.phishtank.com" });
  if (env.enableReconHibp) endpoints.push({ name: "recon:hibp", url: "https://haveibeenpwned.com" });
  if (env.enableReconMalwarebazaar) endpoints.push({ name: "recon:malwarebazaar", url: "https://mb-api.abuse.ch" });
  if (env.enableReconMisp && hasValue(env.mispBaseUrl)) endpoints.push({ name: "recon:misp", url: env.mispBaseUrl as string });

  return endpoints;
}

async function buildEndpointChecks(
  env: AppEnv,
  endpointProbe: EndpointProbe,
  timeoutMs: number,
): Promise<StartupValidationCheck[]> {
  const checks: StartupValidationCheck[] = [];
  const targets = buildEndpointTargets(env);

  for (const target of targets) {
    const result = await endpointProbe(target.url, timeoutMs);
    checks.push({
      kind: "endpoint",
      name: target.name,
      severity: result.reachable ? "ok" : "error",
      detail: result.reachable
        ? `Endpoint reachable (status ${result.statusCode ?? "unknown"}).`
        : `Endpoint unreachable (${result.error ?? "connection error"}).`,
    });
  }

  return checks;
}

function buildCoverageChecks(env: AppEnv): StartupValidationCheck[] {
  const checks: StartupValidationCheck[] = [];
  const ticketLive =
    hasValue(env.jiraBaseUrl) ||
    hasValue(env.githubToken) ||
    (hasValue(env.gitlabProjectId) && hasValue(env.gitlabToken)) ||
    (hasValue(env.freshdeskBaseUrl) && hasValue(env.freshdeskApiKey) && hasValue(env.freshdeskRequesterEmail));
  const alertLive =
    hasValue(env.slackWebhookUrl) ||
    (hasValue(env.slackBotToken) && hasValue(env.slackChannel)) ||
    hasValue(env.pagerdutyRoutingKey) ||
    hasValue(env.alertEmailEndpoint) ||
    hasValue(env.whatsappAccessToken) ||
    hasValue(env.teamsWebhookUrl) ||
    (hasValue(env.splunkHecUrl) && hasValue(env.splunkHecToken)) ||
    (hasValue(env.sentinelEndpoint) && hasValue(env.sentinelAuthToken)) ||
    hasValue(env.prometheusPushgatewayUrl);
  const respondLive = hasValue(env.wazuhBaseUrl) || hasValue(env.firewallBaseUrl);
  const reportLive =
    hasValue(env.securityReportEndpoint) || (hasValue(env.grafanaBaseUrl) && hasValue(env.grafanaApiToken));
  const complyLive = hasValue(env.certinEndpoint);
  const learnLive = hasValue(env.trainingPipelineEndpoint);

  const requiredCoverage = [
    { name: "coverage:ticket", enabled: ticketLive },
    { name: "coverage:alert", enabled: alertLive },
    { name: "coverage:respond", enabled: respondLive },
    { name: "coverage:report", enabled: reportLive },
    { name: "coverage:comply", enabled: complyLive },
    { name: "coverage:learn", enabled: learnLive },
  ];

  for (const item of requiredCoverage) {
    checks.push({
      kind: "coverage",
      name: item.name,
      severity: item.enabled ? "ok" : "error",
      detail: item.enabled
        ? "Live adapter configured."
        : "No live adapter configured; stage will run in fallback mode.",
    });
  }

  return checks;
}

export async function runStartupValidation(
  env: AppEnv,
  options: StartupValidationOptions = {},
): Promise<StartupValidationResult> {
  const role = options.role ?? "worker";
  const timeoutMs = options.timeoutMs ?? 4000;
  const binaryProbe = options.binaryProbe ?? defaultBinaryProbe;
  const endpointProbe = options.endpointProbe ?? defaultEndpointProbe;
  const includeCredentialChecks = env.validateCredentialsOnStart || options.requireLiveAdapterCoverage === true;
  const includeBinaryChecks = options.includeBinaryChecks ?? env.validateCredentialsOnStart;
  const includeEndpointChecks = options.includeEndpointChecks ?? env.validateLiveEndpoints;
  const checks: StartupValidationCheck[] = [];

  if (includeCredentialChecks) {
    checks.push(...buildCredentialChecks(env));
  }

  if (includeBinaryChecks) {
    if (role === "worker" || role === "smoke") {
      checks.push(...buildBinaryChecks(env, binaryProbe));
    } else {
      checks.push({
        kind: "binary",
        name: "binary-checks",
        severity: "warning",
        detail: `Binary checks skipped for role '${role}'.`,
      });
    }
  }

  if (includeEndpointChecks) {
    checks.push(...(await buildEndpointChecks(env, endpointProbe, timeoutMs)));
  }

  if (options.requireLiveAdapterCoverage) {
    checks.push(...buildCoverageChecks(env));
  }

  const errors = checks.filter((check) => check.severity === "error");
  const warnings = checks.filter((check) => check.severity === "warning");
  const result: StartupValidationResult = { checks, errors, warnings };
  const failOnError = options.failOnError ?? env.strictStartupValidation;

  if (failOnError && errors.length > 0) {
    throw new Error(renderStartupValidationSummary(result));
  }

  return result;
}

export function renderStartupValidationSummary(result: StartupValidationResult): string {
  const lines = [
    `startup validation: checks=${result.checks.length} warnings=${result.warnings.length} errors=${result.errors.length}`,
  ];

  for (const check of result.checks) {
    lines.push(`[${check.severity}] ${check.kind}:${check.name} ${check.detail}`);
  }

  return lines.join("\n");
}
