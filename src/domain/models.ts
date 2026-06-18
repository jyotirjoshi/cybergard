export type Criticality = "low" | "medium" | "high" | "critical";

export type Asset = {
  id: string;
  kind: "ip" | "domain" | "url" | "service";
  value: string;
  criticality: Criticality;
};

export type Finding = {
  id: string;
  assetId: string;
  vulnKey: string;
  severity: Criticality;
  cvss: number;
  evidenceHash: string;
};
