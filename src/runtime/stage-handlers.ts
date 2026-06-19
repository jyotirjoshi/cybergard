import { createHash } from "node:crypto";
import type { AppEnv } from "../config/env.js";
import type { StageOutputMap } from "../domain/contracts.js";
import type { StageName } from "../domain/stages.js";
import { makeWhatsAppAdapter } from "../plugins/alert/whatsapp.adapter.js";
import { makeSlackAdapter } from "../plugins/alert/slack.adapter.js";
import { makePagerDutyAdapter } from "../plugins/alert/pagerduty.adapter.js";
import { makeEmailAdapter } from "../plugins/alert/email.adapter.js";
import { makeTeamsAdapter } from "../plugins/alert/teams.adapter.js";
import { makeSplunkAdapter } from "../plugins/alert/splunk.adapter.js";
import { makeSentinelAdapter } from "../plugins/alert/sentinel.adapter.js";
import { makePrometheusAdapter } from "../plugins/alert/prometheus.adapter.js";
import { makeCertInAdapter } from "../plugins/comply/certin.adapter.js";
import { makeAmassAdapter } from "../plugins/discover/amass.adapter.js";
import { makeDnsreconAdapter } from "../plugins/discover/dnsrecon.adapter.js";
import { makeNmapAdapter } from "../plugins/discover/nmap.adapter.js";
import { makeShodanAdapter } from "../plugins/discover/shodan.adapter.js";
import { makeSubfinderAdapter } from "../plugins/discover/subfinder.adapter.js";
import { makeTheHarvesterAdapter } from "../plugins/discover/theharvester.adapter.js";
import { makeTrainingBatchAdapter } from "../plugins/learn/training-batch.adapter.js";
import { makeAbuseIpDbAdapter } from "../plugins/recon/abuseipdb.adapter.js";
import { makeHibpAdapter } from "../plugins/recon/hibp.adapter.js";
import { makeMalwareBazaarAdapter } from "../plugins/recon/malwarebazaar.adapter.js";
import { makeMispAdapter } from "../plugins/recon/misp.adapter.js";
import { makeOtxAdapter } from "../plugins/recon/otx.adapter.js";
import { makePhishTankAdapter } from "../plugins/recon/phishtank.adapter.js";
import { makeUrlhausAdapter } from "../plugins/recon/urlhaus.adapter.js";
import { makeVirusTotalAdapter } from "../plugins/recon/virustotal.adapter.js";
import { makeSecurityReportAdapter } from "../plugins/report/security-report.adapter.js";
import { makeGrafanaAdapter } from "../plugins/report/grafana.adapter.js";
import { makeFirewallAdapter } from "../plugins/respond/firewall.adapter.js";
import { makeWazuhAdapter } from "../plugins/respond/wazuh.adapter.js";
import { makeBanditAdapter } from "../plugins/scan/bandit.adapter.js";
import { makeCheckovAdapter } from "../plugins/scan/checkov.adapter.js";
import { makeEslintSecurityAdapter } from "../plugins/scan/eslint-security.adapter.js";
import { makeFfufAdapter } from "../plugins/scan/ffuf.adapter.js";
import { makeGobusterAdapter } from "../plugins/scan/gobuster.adapter.js";
import { makeNiktoAdapter } from "../plugins/scan/nikto.adapter.js";
import { makeNucleiAdapter } from "../plugins/scan/nuclei.adapter.js";
import { makeSemgrepAdapter } from "../plugins/scan/semgrep.adapter.js";
import { makeSqlmapAdapter } from "../plugins/scan/sqlmap.adapter.js";
import { makeTrivyAdapter } from "../plugins/scan/trivy.adapter.js";
import { makeWpscanAdapter } from "../plugins/scan/wpscan.adapter.js";
import { makeZapAdapter } from "../plugins/scan/zap.adapter.js";
import { makeGithubAdapter } from "../plugins/ticket/github.adapter.js";
import { makeJiraAdapter } from "../plugins/ticket/jira.adapter.js";
import { makeGitlabAdapter } from "../plugins/ticket/gitlab.adapter.js";
import { makeFreshdeskAdapter } from "../plugins/ticket/freshdesk.adapter.js";
import { makeAlertService } from "../stages/alert/alert.service.js";
import { makeComplyService } from "../stages/comply/comply.service.js";
import { makeDiscoverService } from "../stages/discover/discover.service.js";
import { makeEnrichService } from "../stages/enrich/enrich.service.js";
import { makeLearnService } from "../stages/learn/learn.service.js";
import { makePrioritizeService } from "../stages/prioritize/prioritize.service.js";
import { makeReconService } from "../stages/recon/recon.service.js";
import { makeReportService } from "../stages/report/report.service.js";
import { makeRespondService } from "../stages/respond/respond.service.js";
import { makeScanService, type ScanFinding } from "../stages/scan/scan.service.js";
import { makeTicketService } from "../stages/ticket/ticket.service.js";

export type StageHandlers = Record<StageName, (input: any) => Promise<any>>;

export type PipelineRunSeed = {
  tenantId?: string;
  scopeHash?: string;
  scheduleWindow?: string;
  targets?: string[] | string;
  domains?: string[] | string;
  urls?: string[] | string;
  repos?: string[] | string;
  images?: string[] | string;
  existingAssetIds?: string[] | string;
  findings?: unknown[];
  incidents?: unknown[];
  feedbackItems?: unknown[];
};

export type PipelineRunState = {
  seed: Required<
    Pick<PipelineRunSeed, "tenantId" | "scopeHash" | "scheduleWindow"> &
      {
        targets: string[];
        domains: string[];
        urls: string[];
        repos: string[];
        images: string[];
        existingAssetIds: string[];
        findings: unknown[];
        incidents: unknown[];
        feedbackItems: unknown[];
      }
  >;
  outputs: Partial<Record<StageName, unknown>>;
};

export type StageRuntime = {
  stageHandlers: StageHandlers;
  setRunSeed: (runId: string, seed: PipelineRunSeed) => void;
  runStageForRun: <S extends StageName>(runId: string, stage: S) => Promise<StageOutputMap[S]>;
  getRunState: (runId: string) => PipelineRunState | undefined;
  clearRun: (runId: string) => void;
};

type JsonRecord = Record<string, unknown>;

type NormalizedScanFinding = {
  location: string;
  vulnKey: string;
  severity: "critical" | "high" | "medium" | "low";
  cvss: number;
};

function asRecord(value: unknown): JsonRecord | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as JsonRecord;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function readString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function firstString(...values: unknown[]): string | null {
  for (const value of values) {
    const parsed = readString(value);
    if (parsed) {
      return parsed;
    }
  }
  return null;
}

function readNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
}

function normalizeSeverity(value: unknown): "critical" | "high" | "medium" | "low" {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (normalized === "critical" || normalized === "high" || normalized === "medium" || normalized === "low") {
    return normalized;
  }
  if (normalized === "error") {
    return "high";
  }
  if (normalized === "warning") {
    return "medium";
  }
  return "low";
}

function defaultCvssForSeverity(severity: "critical" | "high" | "medium" | "low"): number {
  if (severity === "critical") return 9.8;
  if (severity === "high") return 8.0;
  if (severity === "medium") return 5.5;
  return 3.1;
}

function normalizeArray(value: string[] | string | undefined): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim())
      .filter((item) => item.length > 0);
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }

  return [];
}

function buildEvidenceHash(value: unknown): string {
  const serialized = typeof value === "string" ? value : JSON.stringify(value ?? {});
  return createHash("sha256").update(serialized).digest("hex");
}

function makeAssetRef(prefix: string, location: string, index: number): string {
  const safe = location.replace(/[^a-zA-Z0-9]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  return `${prefix}-${safe || index + 1}`;
}

function coerceScanFinding(source: string, finding: unknown, index: number): ScanFinding {
  const record = asRecord(finding) ?? {};
  const location = firstString(record.location, record.url, record.path, record.host, record.target, source)
    ?? `${source}-${index + 1}`;
  const vulnKey = firstString(
    record.vulnKey,
    record.vulnerabilityId,
    record.id,
    record.template,
    record.templateId,
    source,
  )
    ?? `${source}-finding`;
  const severity = normalizeSeverity(record.severity);
  const cvss = readNumber(record.cvss) ?? defaultCvssForSeverity(severity);

  return {
    assetId: makeAssetRef("asset", location, index),
    vulnKey,
    location,
    evidenceHash: buildEvidenceHash(record.raw ?? finding),
    severity,
    cvss,
  };
}

function makeNormalizedScanFinding(
  source: string,
  data: NormalizedScanFinding,
  raw: unknown,
  index: number,
): ScanFinding {
  return {
    assetId: makeAssetRef("asset", data.location, index),
    vulnKey: data.vulnKey || `${source}-finding`,
    location: data.location || `${source}-${index + 1}`,
    evidenceHash: buildEvidenceHash(raw),
    severity: data.severity,
    cvss: data.cvss,
  };
}

function makeScanDeps(env: AppEnv) {
  const zap = env.enableScanZap && env.zapBaseUrl ? makeZapAdapter(env.zapBaseUrl) : null;
  const nuclei = env.enableScanNuclei ? makeNucleiAdapter() : null;
  const trivy = env.enableScanTrivy ? makeTrivyAdapter() : null;
  const semgrep = env.enableScanSemgrep ? makeSemgrepAdapter() : null;
  const nikto = env.enableScanNikto ? makeNiktoAdapter() : null;
  const sqlmap = env.enableScanSqlmap && env.consentIntrusiveScan ? makeSqlmapAdapter() : null;
  const wpscan = env.enableScanWpscan ? makeWpscanAdapter() : null;
  const bandit = env.enableScanBandit ? makeBanditAdapter() : null;
  const checkov = env.enableScanCheckov ? makeCheckovAdapter() : null;
  const eslintSecurity = env.enableScanEslintSecurity ? makeEslintSecurityAdapter() : null;
  const gobuster = env.enableScanGobuster && env.scanWordlistPath ? makeGobusterAdapter(env.scanWordlistPath) : null;
  const ffuf = env.enableScanFfuf && env.scanWordlistPath ? makeFfufAdapter(env.scanWordlistPath) : null;

  function mapGenericFindings(source: string, findings: unknown[]): ScanFinding[] {
    return findings.map((finding, index) => coerceScanFinding(source, finding, index));
  }

  return {
    zap: {
      scan: async (urls: string[]) => {
        if (!zap) return [];
        const findings = await zap.scan(urls);
        return findings.map((finding, index) => coerceScanFinding("zap", finding, index));
      },
    },
    nuclei: {
      scan: async (urls: string[]) => {
        if (!nuclei) return [];
        const findings = await nuclei.scan(urls);
        return findings.map((finding, index) => {
          const record = asRecord(finding) ?? {};
          const info = asRecord(record.info) ?? {};
          const classification = asRecord(info.classification) ?? {};
          const normalized = {
            location:
              firstString(record["matched-at"], record.matched, record.host, record.url, record.target)
              ?? `nuclei-${index + 1}`,
            vulnKey: firstString(record["template-id"], record.id, record.template, record.vulnKey) ?? "NUCLEI",
            severity: normalizeSeverity(info.severity),
            cvss:
              readNumber(classification.cvss_score)
              ?? readNumber(classification.cvss)
              ?? defaultCvssForSeverity(normalizeSeverity(info.severity)),
          } satisfies NormalizedScanFinding;
          return makeNormalizedScanFinding("nuclei", normalized, finding, index);
        });
      },
    },
    trivy: {
      scan: async (images: string[]) => {
        if (!trivy) return [];
        const scanOutputs = await trivy.scan(images);
        const findings: ScanFinding[] = [];
        let index = 0;

        for (const output of scanOutputs) {
          const outputRecord = asRecord(output) ?? {};
          const image = firstString(outputRecord.image) ?? "image";
          const report = asRecord(outputRecord.raw) ?? {};
          const results = asArray(report.Results);

          if (results.length === 0) {
            findings.push(coerceScanFinding("trivy", output, index));
            index += 1;
            continue;
          }

          for (const result of results) {
            const resultRecord = asRecord(result) ?? {};
            const target = firstString(resultRecord.Target) ?? image;
            const vulnerabilities = asArray(resultRecord.Vulnerabilities);

            if (vulnerabilities.length === 0) {
              continue;
            }

            for (const vulnerability of vulnerabilities) {
              const vulnRecord = asRecord(vulnerability) ?? {};
              const cvssSources = asRecord(vulnRecord.CVSS) ?? {};
              const nvd = asRecord(cvssSources.nvd) ?? {};
              const redhat = asRecord(cvssSources.redhat) ?? {};
              const ghsa = asRecord(cvssSources.ghsa) ?? {};
              const severity = normalizeSeverity(vulnRecord.Severity);

              const normalized = {
                location:
                  `${target}:${firstString(vulnRecord.PkgName, vulnRecord.InstalledVersion) ?? "component"}`,
                vulnKey: firstString(vulnRecord.VulnerabilityID, vulnRecord.PkgName) ?? "TRIVY",
                severity,
                cvss:
                  readNumber(nvd.V3Score)
                  ?? readNumber(redhat.V3Score)
                  ?? readNumber(ghsa.V3Score)
                  ?? defaultCvssForSeverity(severity),
              } satisfies NormalizedScanFinding;

              findings.push(makeNormalizedScanFinding("trivy", normalized, vulnerability, index));
              index += 1;
            }
          }
        }

        return findings;
      },
    },
    semgrep: {
      scan: async (repos: string[]) => {
        if (!semgrep) return [];
        const scanOutputs = await semgrep.scan(repos);
        const findings: ScanFinding[] = [];
        let index = 0;

        for (const output of scanOutputs) {
          const outputRecord = asRecord(output) ?? {};
          const repo = firstString(outputRecord.repo) ?? "repo";
          const report = asRecord(outputRecord.raw) ?? {};
          const results = asArray(report.results);

          if (results.length === 0) {
            findings.push(coerceScanFinding("semgrep", output, index));
            index += 1;
            continue;
          }

          for (const result of results) {
            const resultRecord = asRecord(result) ?? {};
            const extra = asRecord(resultRecord.extra) ?? {};
            const metadata = asRecord(extra.metadata) ?? {};
            const severity = normalizeSeverity(extra.severity);

            const normalized = {
              location: firstString(resultRecord.path, resultRecord.location) ?? repo,
              vulnKey: firstString(resultRecord.check_id, metadata.cwe, metadata.owasp) ?? "SEMGREP",
              severity,
              cvss: readNumber(metadata.cvss) ?? defaultCvssForSeverity(severity),
            } satisfies NormalizedScanFinding;

            findings.push(makeNormalizedScanFinding("semgrep", normalized, result, index));
            index += 1;
          }
        }

        return findings;
      },
    },
    nikto: {
      scan: async (urls: string[]) => {
        if (!nikto) return [];
        return mapGenericFindings("nikto", await nikto.scan(urls));
      },
    },
    gobuster: {
      scan: async (urls: string[]) => {
        if (!gobuster) return [];
        return mapGenericFindings("gobuster", await gobuster.scan(urls));
      },
    },
    ffuf: {
      scan: async (urls: string[]) => {
        if (!ffuf) return [];
        return mapGenericFindings("ffuf", await ffuf.scan(urls));
      },
    },
    sqlmap: {
      scan: async (urls: string[]) => {
        if (!sqlmap) return [];
        return mapGenericFindings("sqlmap", await sqlmap.scan(urls));
      },
    },
    wpscan: {
      scan: async (urls: string[]) => {
        if (!wpscan) return [];
        return mapGenericFindings("wpscan", await wpscan.scan(urls));
      },
    },
    bandit: {
      scan: async (repos: string[]) => {
        if (!bandit) return [];
        return mapGenericFindings("bandit", await bandit.scan(repos));
      },
    },
    checkov: {
      scan: async (repos: string[]) => {
        if (!checkov) return [];
        return mapGenericFindings("checkov", await checkov.scan(repos));
      },
    },
    eslintSecurity: {
      scan: async (repos: string[]) => {
        if (!eslintSecurity) return [];
        return mapGenericFindings("eslint-security", await eslintSecurity.scan(repos));
      },
    },
  };
}

function nonEmptyArray<T>(...values: unknown[]): T[] {
  for (const value of values) {
    if (Array.isArray(value) && value.length > 0) {
      return value as T[];
    }
  }
  return [];
}

function buildReportFindings(state: PipelineRunState): unknown[] {
  return nonEmptyArray(
    asRecord(state.outputs.prioritize)?.priority_queue,
    asRecord(state.outputs.enrich)?.enriched_findings,
    asRecord(state.outputs.scan)?.normalized_findings,
    state.seed.findings,
  );
}

function buildComplyIncidents(state: PipelineRunState): unknown[] {
  const incidents: unknown[] = [...state.seed.incidents];
  const alertOutput = asRecord(state.outputs.alert) ?? {};
  const respondOutput = asRecord(state.outputs.respond) ?? {};
  const ticketOutput = asRecord(state.outputs.ticket) ?? {};

  for (const entry of asArray(alertOutput.unacked_critical)) {
    incidents.push({ source: "alert", detail: entry });
  }

  for (const entry of asArray(respondOutput.actions_failed)) {
    incidents.push({ source: "respond", detail: entry });
  }

  for (const entry of asArray(respondOutput.requires_manual)) {
    incidents.push({ source: "respond", detail: entry });
  }

  for (const entry of asArray(ticketOutput.ticket_failures)) {
    incidents.push({ source: "ticket", detail: entry });
  }

  return incidents;
}

function buildLearnFeedbackItems(state: PipelineRunState): unknown[] {
  const feedbackItems: unknown[] = [...state.seed.feedbackItems];
  const complyOutput = asRecord(state.outputs.comply) ?? {};
  const alertOutput = asRecord(state.outputs.alert) ?? {};
  const ticketOutput = asRecord(state.outputs.ticket) ?? {};

  for (const entry of asArray(complyOutput.control_gaps)) {
    feedbackItems.push({ source: "comply", type: "control_gap", detail: entry });
  }

  for (const entry of asArray(complyOutput.deadline_alerts)) {
    feedbackItems.push({ source: "comply", type: "deadline_alert", detail: entry });
  }

  for (const entry of asArray(alertOutput.unacked_critical)) {
    feedbackItems.push({ source: "alert", type: "critical_unacked", detail: entry });
  }

  for (const entry of asArray(ticketOutput.ticket_failures)) {
    feedbackItems.push({ source: "ticket", type: "ticket_failure", detail: entry });
  }

  return feedbackItems;
}

function mergeSeed(previous: PipelineRunState["seed"], patch: PipelineRunSeed): PipelineRunState["seed"] {
  return {
    tenantId: patch.tenantId ?? previous.tenantId,
    scopeHash: patch.scopeHash ?? previous.scopeHash,
    scheduleWindow: patch.scheduleWindow ?? previous.scheduleWindow,
    targets: patch.targets !== undefined ? normalizeArray(patch.targets) : previous.targets,
    domains: patch.domains !== undefined ? normalizeArray(patch.domains) : previous.domains,
    urls: patch.urls !== undefined ? normalizeArray(patch.urls) : previous.urls,
    repos: patch.repos !== undefined ? normalizeArray(patch.repos) : previous.repos,
    images: patch.images !== undefined ? normalizeArray(patch.images) : previous.images,
    existingAssetIds:
      patch.existingAssetIds !== undefined ? normalizeArray(patch.existingAssetIds) : previous.existingAssetIds,
    findings: patch.findings ?? previous.findings,
    incidents: patch.incidents ?? previous.incidents,
    feedbackItems: patch.feedbackItems ?? previous.feedbackItems,
  };
}

function makeEmptyRunState(runId: string): PipelineRunState {
  return {
    seed: {
      tenantId: `tenant-${runId}`,
      scopeHash: "",
      scheduleWindow: "",
      targets: [],
      domains: [],
      urls: [],
      repos: [],
      images: [],
      existingAssetIds: [],
      findings: [],
      incidents: [],
      feedbackItems: [],
    },
    outputs: {},
  };
}

export function makeStageRuntime(env: AppEnv): StageRuntime {
  const runStates = new Map<string, PipelineRunState>();
  const discoverExistingAssetIds = new Set<string>();
  const nmapAdapter = env.enableDiscoverNmap ? makeNmapAdapter() : null;
  const subfinderAdapter = env.enableDiscoverSubfinder ? makeSubfinderAdapter() : null;
  const amassAdapter = env.enableDiscoverAmass ? makeAmassAdapter() : null;
  const dnsreconAdapter = env.enableDiscoverDnsrecon ? makeDnsreconAdapter() : null;
  const harvesterAdapter = env.enableDiscoverTheharvester ? makeTheHarvesterAdapter() : null;

  const discoverService = makeDiscoverService({
    nmap: nmapAdapter
      ? {
          scan: async (targets) =>
            (await nmapAdapter.scan(targets)).map((asset) => ({
              id: asset.id,
              kind: "ip" as const,
              value: asset.value,
              criticality: "high" as const,
            })),
        }
      : { scan: async () => [] },
    subfinder: subfinderAdapter ?? { find: async () => [] },
    amass: amassAdapter ?? undefined,
    dnsrecon: dnsreconAdapter ?? undefined,
    theharvester: harvesterAdapter ?? undefined,
    shodan: env.shodanApiKey ? makeShodanAdapter(env.shodanApiKey) : { lookup: async () => [] },
    existingAssetIds: discoverExistingAssetIds,
  });

  const reconService = makeReconService({
    otx: env.otxApiKey ? makeOtxAdapter(env.otxApiKey) : { check: async () => ({ malicious: false, source: "otx" }) },
    abuseipdb: env.abuseipdbApiKey
      ? makeAbuseIpDbAdapter(env.abuseipdbApiKey)
      : { check: async () => ({ malicious: false, source: "abuseipdb" }) },
    virustotal: env.virustotalApiKey
      ? makeVirusTotalAdapter(env.virustotalApiKey)
      : { check: async () => ({ malicious: false, source: "virustotal" }) },
    urlhaus: env.enableReconUrlhaus
      ? makeUrlhausAdapter()
      : { check: async () => ({ malicious: false, source: "urlhaus" }) },
    phishtank: env.enableReconPhishtank ? makePhishTankAdapter(env.phishtankApiKey) : undefined,
    hibp: env.enableReconHibp && env.hibpApiKey ? makeHibpAdapter(env.hibpApiKey) : undefined,
    malwarebazaar: env.enableReconMalwarebazaar
      ? makeMalwareBazaarAdapter(env.malwarebazaarApiKey)
      : undefined,
    misp: env.enableReconMisp && env.mispBaseUrl && env.mispApiKey
      ? makeMispAdapter(env.mispBaseUrl, env.mispApiKey)
      : undefined,
  });

  const scanService = makeScanService(makeScanDeps(env));

  const enrichService = makeEnrichService({
    nvdApiKey: env.nvdApiKey,
    aiExplain: async (finding) => {
      const findingRecord = asRecord(finding) ?? {};
      const vulnKey = firstString(findingRecord.vulnKey) ?? "unknown-vuln";
      const location = firstString(findingRecord.location) ?? "unknown-location";
      return `Potential impact for ${vulnKey} at ${location}. Verify exploitability and patch priority.`;
    },
  });

  const prioritizeService = makePrioritizeService();

  const jiraAdapter =
    env.jiraBaseUrl && env.jiraEmail && env.jiraApiToken && env.jiraProjectKey
      ? makeJiraAdapter({
          baseUrl: env.jiraBaseUrl,
          email: env.jiraEmail,
          apiToken: env.jiraApiToken,
          projectKey: env.jiraProjectKey,
          issueType: env.jiraIssueType,
        })
      : null;

  const githubAdapter =
    env.githubOwner && env.githubRepo && env.githubToken
      ? makeGithubAdapter({
          owner: env.githubOwner,
          repo: env.githubRepo,
          token: env.githubToken,
          apiBaseUrl: env.githubApiBaseUrl,
        })
      : null;

  const gitlabAdapter =
    env.gitlabProjectId && env.gitlabToken
      ? makeGitlabAdapter({
          projectId: env.gitlabProjectId,
          token: env.gitlabToken,
          baseUrl: env.gitlabBaseUrl,
        })
      : null;

  const freshdeskAdapter =
    env.freshdeskBaseUrl && env.freshdeskApiKey && env.freshdeskRequesterEmail
      ? makeFreshdeskAdapter({
          baseUrl: env.freshdeskBaseUrl,
          apiKey: env.freshdeskApiKey,
          requesterEmail: env.freshdeskRequesterEmail,
        })
      : null;

  const ticketService = makeTicketService({
    jira: jiraAdapter
      ? {
          createIssue: async (input) =>
            jiraAdapter.createIssue({
              summary: input.title,
              description: input.body,
              priority: input.priority,
              labels: input.labels,
            }),
        }
      : undefined,
    github: githubAdapter
      ? {
          createIssue: async (input) =>
            githubAdapter.createIssue({
              title: input.title,
              body: input.body,
              priority: input.priority,
              labels: input.labels,
            }),
        }
      : undefined,
    gitlab: gitlabAdapter
      ? {
          createIssue: async (input) =>
            gitlabAdapter.createIssue({
              title: input.title,
              body: input.body,
              priority: input.priority,
              labels: input.labels,
            }),
        }
      : undefined,
    freshdesk: freshdeskAdapter
      ? {
          createIssue: async (input) =>
            freshdeskAdapter.createIssue({
              title: input.title,
              body: input.body,
              priority: input.priority,
              labels: input.labels,
            }),
        }
      : undefined,
  });

  const slackAdapter =
    env.slackWebhookUrl || (env.slackBotToken && env.slackChannel)
      ? makeSlackAdapter({
          webhookUrl: env.slackWebhookUrl,
          botToken: env.slackBotToken,
          channel: env.slackChannel,
          apiBaseUrl: env.slackApiBaseUrl,
        })
      : null;

  const pagerDutyAdapter = env.pagerdutyRoutingKey
    ? makePagerDutyAdapter({
        routingKey: env.pagerdutyRoutingKey,
        source: env.pagerdutySource,
        component: env.pagerdutyComponent,
        group: env.pagerdutyGroup,
        class: env.pagerdutyClass,
        apiBaseUrl: env.pagerdutyApiBaseUrl,
      })
    : null;

  const emailRecipients = normalizeArray(env.alertEmailTo);
  const emailAdapter =
    env.alertEmailEndpoint && emailRecipients.length > 0
      ? makeEmailAdapter({
          endpoint: env.alertEmailEndpoint,
          to: emailRecipients,
          from: env.alertEmailFrom,
          authToken: env.alertEmailAuthToken,
        })
      : null;

  const whatsappAdapter =
    env.whatsappPhoneNumberId && env.whatsappAccessToken && env.whatsappTo
      ? makeWhatsAppAdapter({
          phoneNumberId: env.whatsappPhoneNumberId,
          accessToken: env.whatsappAccessToken,
          to: env.whatsappTo,
          apiVersion: env.whatsappApiVersion,
        })
      : null;

  const teamsAdapter = env.teamsWebhookUrl ? makeTeamsAdapter({ webhookUrl: env.teamsWebhookUrl }) : null;
  const splunkAdapter =
    env.splunkHecUrl && env.splunkHecToken
      ? makeSplunkAdapter({
          hecUrl: env.splunkHecUrl,
          token: env.splunkHecToken,
          index: env.splunkHecIndex,
          source: env.splunkHecSource,
        })
      : null;
  const sentinelAdapter =
    env.sentinelEndpoint && env.sentinelAuthToken
      ? makeSentinelAdapter({
          endpoint: env.sentinelEndpoint,
          authToken: env.sentinelAuthToken,
        })
      : null;
  const prometheusAdapter = env.prometheusPushgatewayUrl
    ? makePrometheusAdapter({
        pushgatewayUrl: env.prometheusPushgatewayUrl,
        jobName: env.prometheusJobName,
      })
    : null;

  const alertService = makeAlertService({
    slack: slackAdapter ?? undefined,
    pagerduty: pagerDutyAdapter ?? undefined,
    email: emailAdapter ?? undefined,
    whatsapp: whatsappAdapter ?? undefined,
    teams: teamsAdapter ?? undefined,
    splunk: splunkAdapter ?? undefined,
    sentinel: sentinelAdapter ?? undefined,
    prometheus: prometheusAdapter ?? undefined,
  });

  const respondService = makeRespondService({
    policy: { autoBlockEnabled: env.autoBlockEnabled },
    wazuh:
      env.wazuhBaseUrl && env.wazuhAuthToken
        ? makeWazuhAdapter({
            baseUrl: env.wazuhBaseUrl,
            authToken: env.wazuhAuthToken,
            apiPath: env.wazuhApiPath,
          })
        : undefined,
    firewall: env.firewallBaseUrl
      ? makeFirewallAdapter({
          baseUrl: env.firewallBaseUrl,
          apiKey: env.firewallApiKey,
          blockPath: env.firewallBlockPath,
        })
      : undefined,
  });

  const reportService = makeReportService({
    reportGenerator: env.securityReportEndpoint
      ? makeSecurityReportAdapter({
          endpoint: env.securityReportEndpoint,
          authToken: env.securityReportAuthToken,
        })
      : undefined,
    dashboardPublisher:
      env.grafanaBaseUrl && env.grafanaApiToken
        ? makeGrafanaAdapter({
            baseUrl: env.grafanaBaseUrl,
            apiToken: env.grafanaApiToken,
            dashboardUid: env.grafanaDashboardUid,
          })
        : undefined,
  });

  const complyService = makeComplyService({
    certin: env.certinEndpoint
      ? makeCertInAdapter({
          endpoint: env.certinEndpoint,
          authToken: env.certinAuthToken,
        })
      : undefined,
    controlGapAnalyzer: {
      analyze: async ({ incidents }) => ({
        controlGaps:
          incidents.length > 0
            ? [{ control: "IR-1", gap: "incident-closure-workflow", open_incidents: incidents.length }]
            : [],
        deadlineAlerts: incidents.map((incident, index) => ({
          id: `certin-deadline-${index + 1}`,
          due_in_hours: 6,
          incident,
        })),
      }),
    },
  });

  const learnService = makeLearnService({
    trainingPipeline: env.trainingPipelineEndpoint
      ? makeTrainingBatchAdapter({
          endpoint: env.trainingPipelineEndpoint,
          authToken: env.trainingPipelineAuthToken,
        })
      : undefined,
  });

  const stageHandlers: StageHandlers = {
    discover: discoverService.runDiscoverStage,
    recon: reconService.runReconStage,
    scan: scanService.runScanStage,
    enrich: enrichService.runEnrichStage,
    prioritize: prioritizeService.runPrioritizeStage,
    ticket: ticketService.runTicketStage,
    alert: alertService.runAlertStage,
    respond: respondService.runRespondStage,
    report: reportService.runReportStage,
    comply: complyService.runComplyStage,
    learn: learnService.runLearnStage,
  };

  function getOrCreateRunState(runId: string): PipelineRunState {
    const existing = runStates.get(runId);
    if (existing) {
      return existing;
    }

    const created = makeEmptyRunState(runId);
    runStates.set(runId, created);
    return created;
  }

  function buildStageInput(stage: StageName, runId: string, state: PipelineRunState): unknown {
    if (stage === "discover") {
      discoverExistingAssetIds.clear();
      for (const assetId of state.seed.existingAssetIds) {
        discoverExistingAssetIds.add(assetId);
      }

      return {
        tenantId: state.seed.tenantId,
        targets: state.seed.targets,
        domains: state.seed.domains,
      };
    }

    if (stage === "recon") {
      const discoverOutput = asRecord(state.outputs.discover) ?? {};
      return {
        assets: asArray(discoverOutput.assets),
      };
    }

    if (stage === "scan") {
      return {
        urls: state.seed.urls,
        repos: state.seed.repos,
        images: state.seed.images,
      };
    }

    if (stage === "enrich") {
      const scanOutput = asRecord(state.outputs.scan) ?? {};
      return {
        normalized_findings: asArray(scanOutput.normalized_findings),
      };
    }

    if (stage === "prioritize") {
      const enrichOutput = asRecord(state.outputs.enrich) ?? {};
      return {
        enriched_findings: asArray(enrichOutput.enriched_findings),
      };
    }

    if (stage === "ticket") {
      const prioritizeOutput = asRecord(state.outputs.prioritize) ?? {};
      return {
        priority_queue: asArray(prioritizeOutput.priority_queue),
      };
    }

    if (stage === "alert") {
      const ticketOutput = asRecord(state.outputs.ticket) ?? {};
      return {
        created_tickets: asArray(ticketOutput.created_tickets),
      };
    }

    if (stage === "respond") {
      const reconOutput = asRecord(state.outputs.recon) ?? {};
      return {
        block_candidates: asArray(reconOutput.block_candidates).map((candidate) => String(candidate)),
      };
    }

    if (stage === "report") {
      return {
        runId,
        findings: buildReportFindings(state),
      };
    }

    if (stage === "comply") {
      return {
        incidents: buildComplyIncidents(state),
      };
    }

    return {
      feedback_items: buildLearnFeedbackItems(state),
    };
  }

  return {
    stageHandlers,
    setRunSeed(runId: string, seed: PipelineRunSeed): void {
      const state = getOrCreateRunState(runId);
      state.seed = mergeSeed(state.seed, seed);
    },

    async runStageForRun<S extends StageName>(runId: string, stage: S): Promise<StageOutputMap[S]> {
      const state = getOrCreateRunState(runId);
      const input = buildStageInput(stage, runId, state);
      const output = await stageHandlers[stage](input);
      state.outputs[stage] = output;
      return output as StageOutputMap[S];
    },

    getRunState(runId: string): PipelineRunState | undefined {
      return runStates.get(runId);
    },

    clearRun(runId: string): void {
      runStates.delete(runId);
    },
  };
}
