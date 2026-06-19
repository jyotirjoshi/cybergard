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
| scan | zap | api | real |
| scan | nuclei | cli | real |
| scan | trivy | cli | real |
| scan | semgrep | cli | real |
| enrich | cve enricher | service | real |
| prioritize | risk engine | service | real |
| ticket | jira/github | adapter | adapter-driven (fallback enabled) |
| alert | slack/pagerduty/email/whatsapp | adapter | adapter-driven (fallback enabled) |
| respond | wazuh/firewall | adapter | adapter-driven (policy gated) |
| report | report generator | adapter | adapter-driven (fallback enabled) |
| comply | cert-in builder | adapter | adapter-driven (fallback enabled) |
| learn | training pipeline | adapter | adapter-driven (fallback enabled) |
