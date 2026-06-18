export type Criticality = "low" | "medium" | "high" | "critical";

export type Asset = {
  id: string;
  kind: "ip" | "domain" | "url" | "service";
  value: string;
  criticality: Criticality;
};

export type Finding = {
  id: string;
  asset_id: string;
  vuln_key: string;
  location: string;
  severity: Criticality;
  cvss: number;
  evidence_hash: string;
};
