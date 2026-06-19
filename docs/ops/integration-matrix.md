# Integration Matrix

| Stage | Tool | Mode | Status |
| --- | --- | --- | --- |
| discover | nmap | cli | real |
| discover | subfinder | cli | real |
| discover | amass | cli | real (feature-flagged) |
| discover | dnsrecon | cli | real (feature-flagged) |
| discover | theHarvester | cli | real (feature-flagged) |
| discover | shodan | api | real |
| recon | otx | api | real |
| recon | abuseipdb | api | real |
| recon | virustotal | api | real |
| recon | urlhaus | api | real |
| recon | phishtank | api | real (feature-flagged) |
| recon | haveibeenpwned | api | real (feature-flagged) |
| recon | malwarebazaar | api | real (feature-flagged) |
| recon | misp | api | real (feature-flagged) |
| scan | zap | api | real |
| scan | nuclei | cli | real |
| scan | trivy | cli | real |
| scan | semgrep | cli | real |
| scan | nikto | cli | real (feature-flagged) |
| scan | gobuster | cli | real (feature-flagged) |
| scan | ffuf | cli | real (feature-flagged) |
| scan | sqlmap | cli | real (feature-flagged, consent-gated) |
| scan | wpscan | cli | real (feature-flagged) |
| scan | bandit | cli | real (feature-flagged) |
| scan | checkov | cli | real (feature-flagged) |
| scan | eslint-security | cli | real (feature-flagged) |
| enrich | cve enricher | service | real |
| prioritize | risk engine | service | real |
| ticket | jira/github | adapter | adapter-driven (fallback enabled) |
| ticket | gitlab/freshdesk | adapter | adapter-driven (phase-2 integrated, fallback enabled) |
| alert | slack/pagerduty/email/whatsapp | adapter | adapter-driven (fallback enabled) |
| alert | teams/splunk/sentinel/prometheus | adapter | adapter-driven (phase-2 integrated, fallback enabled) |
| respond | wazuh/firewall | adapter | adapter-driven (policy gated) |
| report | report generator | adapter | adapter-driven (fallback enabled) |
| report | grafana dashboard sync | adapter | adapter-driven (phase-2 integrated) |
| comply | cert-in builder | adapter | adapter-driven (fallback enabled) |
| learn | training pipeline | adapter | adapter-driven (fallback enabled) |
| ops | startup validation | internal | real (credential/binary/endpoint checks) |
| ops | smoke runs | internal | real (`smoke:staging`, `smoke:prod`) |
