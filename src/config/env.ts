import { z } from "zod";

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
  NVD_API_KEY: z.string().min(1).optional(),
  ZAP_BASE_URL: z.string().min(1).optional(),

  JIRA_BASE_URL: z.string().min(1).optional(),
  JIRA_EMAIL: z.string().min(1).optional(),
  JIRA_API_TOKEN: z.string().min(1).optional(),
  JIRA_PROJECT_KEY: z.string().min(1).optional(),
  JIRA_ISSUE_TYPE: z.string().min(1).optional(),

  GITHUB_OWNER: z.string().min(1).optional(),
  GITHUB_REPO: z.string().min(1).optional(),
  GITHUB_TOKEN: z.string().min(1).optional(),
  GITHUB_API_BASE_URL: z.string().min(1).optional(),

  SLACK_WEBHOOK_URL: z.string().min(1).optional(),
  SLACK_BOT_TOKEN: z.string().min(1).optional(),
  SLACK_CHANNEL: z.string().min(1).optional(),
  SLACK_API_BASE_URL: z.string().min(1).optional(),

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

  CERTIN_ENDPOINT: z.string().min(1).optional(),
  CERTIN_AUTH_TOKEN: z.string().min(1).optional(),

  TRAINING_PIPELINE_ENDPOINT: z.string().min(1).optional(),
  TRAINING_PIPELINE_AUTH_TOKEN: z.string().min(1).optional(),

  MIGRATE_ON_START: booleanFlag,
  AUTO_BLOCK_ENABLED: booleanFlag,
  CONSENT_INTRUSIVE_SCAN: booleanFlag,

  ENABLE_DISCOVER_NMAP: booleanFlag,
  ENABLE_DISCOVER_SUBFINDER: booleanFlag,
  ENABLE_DISCOVER_AMASS: booleanFlag,
  ENABLE_DISCOVER_DNSRECON: booleanFlag,
  ENABLE_DISCOVER_THEHARVESTER: booleanFlag,
  ENABLE_RECON_URLHAUS: booleanFlag,
  ENABLE_SCAN_ZAP: booleanFlag,
  ENABLE_SCAN_NUCLEI: booleanFlag,
  ENABLE_SCAN_TRIVY: booleanFlag,
  ENABLE_SCAN_SEMGREP: booleanFlag,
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
  nvdApiKey?: string;
  zapBaseUrl?: string;

  jiraBaseUrl?: string;
  jiraEmail?: string;
  jiraApiToken?: string;
  jiraProjectKey?: string;
  jiraIssueType?: string;

  githubOwner?: string;
  githubRepo?: string;
  githubToken?: string;
  githubApiBaseUrl?: string;

  slackWebhookUrl?: string;
  slackBotToken?: string;
  slackChannel?: string;
  slackApiBaseUrl?: string;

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

  certinEndpoint?: string;
  certinAuthToken?: string;

  trainingPipelineEndpoint?: string;
  trainingPipelineAuthToken?: string;

  migrateOnStart: boolean;
  autoBlockEnabled: boolean;
  consentIntrusiveScan: boolean;

  enableDiscoverNmap: boolean;
  enableDiscoverSubfinder: boolean;
  enableDiscoverAmass: boolean;
  enableDiscoverDnsrecon: boolean;
  enableDiscoverTheharvester: boolean;
  enableReconUrlhaus: boolean;
  enableScanZap: boolean;
  enableScanNuclei: boolean;
  enableScanTrivy: boolean;
  enableScanSemgrep: boolean;
};

export function loadEnv(raw: NodeJS.ProcessEnv): AppEnv {
  const parsed = schema.parse(raw);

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
    nvdApiKey: parsed.NVD_API_KEY,
    zapBaseUrl: parsed.ZAP_BASE_URL,

    jiraBaseUrl: parsed.JIRA_BASE_URL,
    jiraEmail: parsed.JIRA_EMAIL,
    jiraApiToken: parsed.JIRA_API_TOKEN,
    jiraProjectKey: parsed.JIRA_PROJECT_KEY,
    jiraIssueType: parsed.JIRA_ISSUE_TYPE,

    githubOwner: parsed.GITHUB_OWNER,
    githubRepo: parsed.GITHUB_REPO,
    githubToken: parsed.GITHUB_TOKEN,
    githubApiBaseUrl: parsed.GITHUB_API_BASE_URL,

    slackWebhookUrl: parsed.SLACK_WEBHOOK_URL,
    slackBotToken: parsed.SLACK_BOT_TOKEN,
    slackChannel: parsed.SLACK_CHANNEL,
    slackApiBaseUrl: parsed.SLACK_API_BASE_URL,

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

    certinEndpoint: parsed.CERTIN_ENDPOINT,
    certinAuthToken: parsed.CERTIN_AUTH_TOKEN,

    trainingPipelineEndpoint: parsed.TRAINING_PIPELINE_ENDPOINT,
    trainingPipelineAuthToken: parsed.TRAINING_PIPELINE_AUTH_TOKEN,

    migrateOnStart: parsed.MIGRATE_ON_START,
    autoBlockEnabled: parsed.AUTO_BLOCK_ENABLED,
    consentIntrusiveScan: parsed.CONSENT_INTRUSIVE_SCAN,

    enableDiscoverNmap: parsed.ENABLE_DISCOVER_NMAP,
    enableDiscoverSubfinder: parsed.ENABLE_DISCOVER_SUBFINDER,
    enableDiscoverAmass: parsed.ENABLE_DISCOVER_AMASS,
    enableDiscoverDnsrecon: parsed.ENABLE_DISCOVER_DNSRECON,
    enableDiscoverTheharvester: parsed.ENABLE_DISCOVER_THEHARVESTER,
    enableReconUrlhaus: parsed.ENABLE_RECON_URLHAUS,
    enableScanZap: parsed.ENABLE_SCAN_ZAP,
    enableScanNuclei: parsed.ENABLE_SCAN_NUCLEI,
    enableScanTrivy: parsed.ENABLE_SCAN_TRIVY,
    enableScanSemgrep: parsed.ENABLE_SCAN_SEMGREP,
  };
}
