import { z } from "zod";
import { hydrateFileBackedSecrets } from "../security/secrets.js";

const booleanFlag = z
  .preprocess((value) => {
    if (typeof value === "boolean") return value;
    if (typeof value !== "string") return value;
    const normalized = value.trim().toLowerCase();
    if (["1", "true", "yes", "on"].includes(normalized)) return true;
    if (["0", "false", "no", "off"].includes(normalized)) return false;
    return value;
  }, z.boolean())
  .optional()
  .default(false);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  POSTGRES_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  S3_ENDPOINT: z.string().min(1).optional(),
  S3_BUCKET: z.string().min(1).optional(),

  SHODAN_API_KEY: z.string().min(1).optional(),
  OTX_API_KEY: z.string().min(1).optional(),
  ABUSEIPDB_API_KEY: z.string().min(1).optional(),
  VIRUSTOTAL_API_KEY: z.string().min(1).optional(),
  PHISHTANK_API_KEY: z.string().min(1).optional(),
  HIBP_API_KEY: z.string().min(1).optional(),
  MALWAREBAZAAR_API_KEY: z.string().min(1).optional(),
  MISP_BASE_URL: z.string().min(1).optional(),
  MISP_API_KEY: z.string().min(1).optional(),
  NVD_API_KEY: z.string().min(1).optional(),
  ZAP_BASE_URL: z.string().min(1).optional(),
  SCAN_WORDLIST_PATH: z.string().min(1).optional(),

  JIRA_BASE_URL: z.string().min(1).optional(),
  JIRA_EMAIL: z.string().min(1).optional(),
  JIRA_API_TOKEN: z.string().min(1).optional(),
  JIRA_PROJECT_KEY: z.string().min(1).optional(),
  JIRA_ISSUE_TYPE: z.string().min(1).optional(),

  GITHUB_OWNER: z.string().min(1).optional(),
  GITHUB_REPO: z.string().min(1).optional(),
  GITHUB_TOKEN: z.string().min(1).optional(),
  GITHUB_API_BASE_URL: z.string().min(1).optional(),
  GITLAB_BASE_URL: z.string().min(1).optional(),
  GITLAB_PROJECT_ID: z.string().min(1).optional(),
  GITLAB_TOKEN: z.string().min(1).optional(),
  FRESHDESK_BASE_URL: z.string().min(1).optional(),
  FRESHDESK_API_KEY: z.string().min(1).optional(),
  FRESHDESK_REQUESTER_EMAIL: z.string().min(1).optional(),

  SLACK_WEBHOOK_URL: z.string().min(1).optional(),
  SLACK_BOT_TOKEN: z.string().min(1).optional(),
  SLACK_CHANNEL: z.string().min(1).optional(),
  SLACK_API_BASE_URL: z.string().min(1).optional(),
  TEAMS_WEBHOOK_URL: z.string().min(1).optional(),
  SPLUNK_HEC_URL: z.string().min(1).optional(),
  SPLUNK_HEC_TOKEN: z.string().min(1).optional(),
  SPLUNK_HEC_INDEX: z.string().min(1).optional(),
  SPLUNK_HEC_SOURCE: z.string().min(1).optional(),
  SENTINEL_ENDPOINT: z.string().min(1).optional(),
  SENTINEL_AUTH_TOKEN: z.string().min(1).optional(),
  PROMETHEUS_PUSHGATEWAY_URL: z.string().min(1).optional(),
  PROMETHEUS_JOB_NAME: z.string().min(1).optional(),

  PAGERDUTY_ROUTING_KEY: z.string().min(1).optional(),
  PAGERDUTY_SOURCE: z.string().min(1).optional(),
  PAGERDUTY_COMPONENT: z.string().min(1).optional(),
  PAGERDUTY_GROUP: z.string().min(1).optional(),
  PAGERDUTY_CLASS: z.string().min(1).optional(),
  PAGERDUTY_API_BASE_URL: z.string().min(1).optional(),

  ALERT_EMAIL_ENDPOINT: z.string().min(1).optional(),
  ALERT_EMAIL_TO: z.string().min(1).optional(),
  ALERT_EMAIL_FROM: z.string().min(1).optional(),
  ALERT_EMAIL_AUTH_TOKEN: z.string().min(1).optional(),

  WHATSAPP_PHONE_NUMBER_ID: z.string().min(1).optional(),
  WHATSAPP_ACCESS_TOKEN: z.string().min(1).optional(),
  WHATSAPP_TO: z.string().min(1).optional(),
  WHATSAPP_API_VERSION: z.string().min(1).optional(),

  WAZUH_BASE_URL: z.string().min(1).optional(),
  WAZUH_AUTH_TOKEN: z.string().min(1).optional(),
  WAZUH_API_PATH: z.string().min(1).optional(),

  FIREWALL_BASE_URL: z.string().min(1).optional(),
  FIREWALL_API_KEY: z.string().min(1).optional(),
  FIREWALL_BLOCK_PATH: z.string().min(1).optional(),

  SECURITY_REPORT_ENDPOINT: z.string().min(1).optional(),
  SECURITY_REPORT_AUTH_TOKEN: z.string().min(1).optional(),
  GRAFANA_BASE_URL: z.string().min(1).optional(),
  GRAFANA_API_TOKEN: z.string().min(1).optional(),
  GRAFANA_DASHBOARD_UID: z.string().min(1).optional(),

  CERTIN_ENDPOINT: z.string().min(1).optional(),
  CERTIN_AUTH_TOKEN: z.string().min(1).optional(),

  TRAINING_PIPELINE_ENDPOINT: z.string().min(1).optional(),
  TRAINING_PIPELINE_AUTH_TOKEN: z.string().min(1).optional(),

  VALIDATE_CREDENTIALS_ON_START: booleanFlag,
  STRICT_STARTUP_VALIDATION: booleanFlag,
  VALIDATE_LIVE_ENDPOINTS: booleanFlag,
  ENABLE_METRICS_ENDPOINT: booleanFlag,
  MIGRATE_ON_START: booleanFlag,
  AUTO_BLOCK_ENABLED: booleanFlag,
  CONSENT_INTRUSIVE_SCAN: booleanFlag,

  ENABLE_DISCOVER_NMAP: booleanFlag,
  ENABLE_DISCOVER_SUBFINDER: booleanFlag,
  ENABLE_DISCOVER_AMASS: booleanFlag,
  ENABLE_DISCOVER_DNSRECON: booleanFlag,
  ENABLE_DISCOVER_THEHARVESTER: booleanFlag,
  ENABLE_RECON_URLHAUS: booleanFlag,
  ENABLE_RECON_PHISHTANK: booleanFlag,
  ENABLE_RECON_HIBP: booleanFlag,
  ENABLE_RECON_MALWAREBAZAAR: booleanFlag,
  ENABLE_RECON_MISP: booleanFlag,
  ENABLE_SCAN_ZAP: booleanFlag,
  ENABLE_SCAN_NUCLEI: booleanFlag,
  ENABLE_SCAN_TRIVY: booleanFlag,
  ENABLE_SCAN_SEMGREP: booleanFlag,
  ENABLE_SCAN_NIKTO: booleanFlag,
  ENABLE_SCAN_GOBUSTER: booleanFlag,
  ENABLE_SCAN_FFUF: booleanFlag,
  ENABLE_SCAN_SQLMAP: booleanFlag,
  ENABLE_SCAN_WPSCAN: booleanFlag,
  ENABLE_SCAN_BANDIT: booleanFlag,
  ENABLE_SCAN_CHECKOV: booleanFlag,
  ENABLE_SCAN_ESLINT_SECURITY: booleanFlag,
});

export type AppEnv = {
  nodeEnv: "development" | "test" | "production";
  postgresUrl: string;
  redisUrl: string;
  s3Endpoint?: string;
  s3Bucket?: string;

  shodanApiKey?: string;
  otxApiKey?: string;
  abuseipdbApiKey?: string;
  virustotalApiKey?: string;
  phishtankApiKey?: string;
  hibpApiKey?: string;
  malwarebazaarApiKey?: string;
  mispBaseUrl?: string;
  mispApiKey?: string;
  nvdApiKey?: string;
  zapBaseUrl?: string;
  scanWordlistPath?: string;

  jiraBaseUrl?: string;
  jiraEmail?: string;
  jiraApiToken?: string;
  jiraProjectKey?: string;
  jiraIssueType?: string;

  githubOwner?: string;
  githubRepo?: string;
  githubToken?: string;
  githubApiBaseUrl?: string;
  gitlabBaseUrl?: string;
  gitlabProjectId?: string;
  gitlabToken?: string;
  freshdeskBaseUrl?: string;
  freshdeskApiKey?: string;
  freshdeskRequesterEmail?: string;

  slackWebhookUrl?: string;
  slackBotToken?: string;
  slackChannel?: string;
  slackApiBaseUrl?: string;
  teamsWebhookUrl?: string;
  splunkHecUrl?: string;
  splunkHecToken?: string;
  splunkHecIndex?: string;
  splunkHecSource?: string;
  sentinelEndpoint?: string;
  sentinelAuthToken?: string;
  prometheusPushgatewayUrl?: string;
  prometheusJobName?: string;

  pagerdutyRoutingKey?: string;
  pagerdutySource?: string;
  pagerdutyComponent?: string;
  pagerdutyGroup?: string;
  pagerdutyClass?: string;
  pagerdutyApiBaseUrl?: string;

  alertEmailEndpoint?: string;
  alertEmailTo?: string;
  alertEmailFrom?: string;
  alertEmailAuthToken?: string;

  whatsappPhoneNumberId?: string;
  whatsappAccessToken?: string;
  whatsappTo?: string;
  whatsappApiVersion?: string;

  wazuhBaseUrl?: string;
  wazuhAuthToken?: string;
  wazuhApiPath?: string;

  firewallBaseUrl?: string;
  firewallApiKey?: string;
  firewallBlockPath?: string;

  securityReportEndpoint?: string;
  securityReportAuthToken?: string;
  grafanaBaseUrl?: string;
  grafanaApiToken?: string;
  grafanaDashboardUid?: string;

  certinEndpoint?: string;
  certinAuthToken?: string;

  trainingPipelineEndpoint?: string;
  trainingPipelineAuthToken?: string;

  validateCredentialsOnStart: boolean;
  strictStartupValidation: boolean;
  validateLiveEndpoints: boolean;
  enableMetricsEndpoint: boolean;
  migrateOnStart: boolean;
  autoBlockEnabled: boolean;
  consentIntrusiveScan: boolean;

  enableDiscoverNmap: boolean;
  enableDiscoverSubfinder: boolean;
  enableDiscoverAmass: boolean;
  enableDiscoverDnsrecon: boolean;
  enableDiscoverTheharvester: boolean;
  enableReconUrlhaus: boolean;
  enableReconPhishtank: boolean;
  enableReconHibp: boolean;
  enableReconMalwarebazaar: boolean;
  enableReconMisp: boolean;
  enableScanZap: boolean;
  enableScanNuclei: boolean;
  enableScanTrivy: boolean;
  enableScanSemgrep: boolean;
  enableScanNikto: boolean;
  enableScanGobuster: boolean;
  enableScanFfuf: boolean;
  enableScanSqlmap: boolean;
  enableScanWpscan: boolean;
  enableScanBandit: boolean;
  enableScanCheckov: boolean;
  enableScanEslintSecurity: boolean;
};

export function loadEnv(raw: NodeJS.ProcessEnv): AppEnv {
  const parsed = schema.parse(hydrateFileBackedSecrets(raw));

  return {
    nodeEnv: parsed.NODE_ENV,
    postgresUrl: parsed.POSTGRES_URL,
    redisUrl: parsed.REDIS_URL,
    s3Endpoint: parsed.S3_ENDPOINT,
    s3Bucket: parsed.S3_BUCKET,

    shodanApiKey: parsed.SHODAN_API_KEY,
    otxApiKey: parsed.OTX_API_KEY,
    abuseipdbApiKey: parsed.ABUSEIPDB_API_KEY,
    virustotalApiKey: parsed.VIRUSTOTAL_API_KEY,
    phishtankApiKey: parsed.PHISHTANK_API_KEY,
    hibpApiKey: parsed.HIBP_API_KEY,
    malwarebazaarApiKey: parsed.MALWAREBAZAAR_API_KEY,
    mispBaseUrl: parsed.MISP_BASE_URL,
    mispApiKey: parsed.MISP_API_KEY,
    nvdApiKey: parsed.NVD_API_KEY,
    zapBaseUrl: parsed.ZAP_BASE_URL,
    scanWordlistPath: parsed.SCAN_WORDLIST_PATH,

    jiraBaseUrl: parsed.JIRA_BASE_URL,
    jiraEmail: parsed.JIRA_EMAIL,
    jiraApiToken: parsed.JIRA_API_TOKEN,
    jiraProjectKey: parsed.JIRA_PROJECT_KEY,
    jiraIssueType: parsed.JIRA_ISSUE_TYPE,

    githubOwner: parsed.GITHUB_OWNER,
    githubRepo: parsed.GITHUB_REPO,
    githubToken: parsed.GITHUB_TOKEN,
    githubApiBaseUrl: parsed.GITHUB_API_BASE_URL,
    gitlabBaseUrl: parsed.GITLAB_BASE_URL,
    gitlabProjectId: parsed.GITLAB_PROJECT_ID,
    gitlabToken: parsed.GITLAB_TOKEN,
    freshdeskBaseUrl: parsed.FRESHDESK_BASE_URL,
    freshdeskApiKey: parsed.FRESHDESK_API_KEY,
    freshdeskRequesterEmail: parsed.FRESHDESK_REQUESTER_EMAIL,

    slackWebhookUrl: parsed.SLACK_WEBHOOK_URL,
    slackBotToken: parsed.SLACK_BOT_TOKEN,
    slackChannel: parsed.SLACK_CHANNEL,
    slackApiBaseUrl: parsed.SLACK_API_BASE_URL,
    teamsWebhookUrl: parsed.TEAMS_WEBHOOK_URL,
    splunkHecUrl: parsed.SPLUNK_HEC_URL,
    splunkHecToken: parsed.SPLUNK_HEC_TOKEN,
    splunkHecIndex: parsed.SPLUNK_HEC_INDEX,
    splunkHecSource: parsed.SPLUNK_HEC_SOURCE,
    sentinelEndpoint: parsed.SENTINEL_ENDPOINT,
    sentinelAuthToken: parsed.SENTINEL_AUTH_TOKEN,
    prometheusPushgatewayUrl: parsed.PROMETHEUS_PUSHGATEWAY_URL,
    prometheusJobName: parsed.PROMETHEUS_JOB_NAME,

    pagerdutyRoutingKey: parsed.PAGERDUTY_ROUTING_KEY,
    pagerdutySource: parsed.PAGERDUTY_SOURCE,
    pagerdutyComponent: parsed.PAGERDUTY_COMPONENT,
    pagerdutyGroup: parsed.PAGERDUTY_GROUP,
    pagerdutyClass: parsed.PAGERDUTY_CLASS,
    pagerdutyApiBaseUrl: parsed.PAGERDUTY_API_BASE_URL,

    alertEmailEndpoint: parsed.ALERT_EMAIL_ENDPOINT,
    alertEmailTo: parsed.ALERT_EMAIL_TO,
    alertEmailFrom: parsed.ALERT_EMAIL_FROM,
    alertEmailAuthToken: parsed.ALERT_EMAIL_AUTH_TOKEN,

    whatsappPhoneNumberId: parsed.WHATSAPP_PHONE_NUMBER_ID,
    whatsappAccessToken: parsed.WHATSAPP_ACCESS_TOKEN,
    whatsappTo: parsed.WHATSAPP_TO,
    whatsappApiVersion: parsed.WHATSAPP_API_VERSION,

    wazuhBaseUrl: parsed.WAZUH_BASE_URL,
    wazuhAuthToken: parsed.WAZUH_AUTH_TOKEN,
    wazuhApiPath: parsed.WAZUH_API_PATH,

    firewallBaseUrl: parsed.FIREWALL_BASE_URL,
    firewallApiKey: parsed.FIREWALL_API_KEY,
    firewallBlockPath: parsed.FIREWALL_BLOCK_PATH,

    securityReportEndpoint: parsed.SECURITY_REPORT_ENDPOINT,
    securityReportAuthToken: parsed.SECURITY_REPORT_AUTH_TOKEN,
    grafanaBaseUrl: parsed.GRAFANA_BASE_URL,
    grafanaApiToken: parsed.GRAFANA_API_TOKEN,
    grafanaDashboardUid: parsed.GRAFANA_DASHBOARD_UID,

    certinEndpoint: parsed.CERTIN_ENDPOINT,
    certinAuthToken: parsed.CERTIN_AUTH_TOKEN,

    trainingPipelineEndpoint: parsed.TRAINING_PIPELINE_ENDPOINT,
    trainingPipelineAuthToken: parsed.TRAINING_PIPELINE_AUTH_TOKEN,

    validateCredentialsOnStart: parsed.VALIDATE_CREDENTIALS_ON_START,
    strictStartupValidation: parsed.STRICT_STARTUP_VALIDATION,
    validateLiveEndpoints: parsed.VALIDATE_LIVE_ENDPOINTS,
    enableMetricsEndpoint: parsed.ENABLE_METRICS_ENDPOINT,
    migrateOnStart: parsed.MIGRATE_ON_START,
    autoBlockEnabled: parsed.AUTO_BLOCK_ENABLED,
    consentIntrusiveScan: parsed.CONSENT_INTRUSIVE_SCAN,

    enableDiscoverNmap: parsed.ENABLE_DISCOVER_NMAP,
    enableDiscoverSubfinder: parsed.ENABLE_DISCOVER_SUBFINDER,
    enableDiscoverAmass: parsed.ENABLE_DISCOVER_AMASS,
    enableDiscoverDnsrecon: parsed.ENABLE_DISCOVER_DNSRECON,
    enableDiscoverTheharvester: parsed.ENABLE_DISCOVER_THEHARVESTER,
    enableReconUrlhaus: parsed.ENABLE_RECON_URLHAUS,
    enableReconPhishtank: parsed.ENABLE_RECON_PHISHTANK,
    enableReconHibp: parsed.ENABLE_RECON_HIBP,
    enableReconMalwarebazaar: parsed.ENABLE_RECON_MALWAREBAZAAR,
    enableReconMisp: parsed.ENABLE_RECON_MISP,
    enableScanZap: parsed.ENABLE_SCAN_ZAP,
    enableScanNuclei: parsed.ENABLE_SCAN_NUCLEI,
    enableScanTrivy: parsed.ENABLE_SCAN_TRIVY,
    enableScanSemgrep: parsed.ENABLE_SCAN_SEMGREP,
    enableScanNikto: parsed.ENABLE_SCAN_NIKTO,
    enableScanGobuster: parsed.ENABLE_SCAN_GOBUSTER,
    enableScanFfuf: parsed.ENABLE_SCAN_FFUF,
    enableScanSqlmap: parsed.ENABLE_SCAN_SQLMAP,
    enableScanWpscan: parsed.ENABLE_SCAN_WPSCAN,
    enableScanBandit: parsed.ENABLE_SCAN_BANDIT,
    enableScanCheckov: parsed.ENABLE_SCAN_CHECKOV,
    enableScanEslintSecurity: parsed.ENABLE_SCAN_ESLINT_SECURITY,
  };
}
