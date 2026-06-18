type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;
};

type NormalizedFindingInsert = {
  id: string;
  assetId: string;
  vulnKey: string;
  severity: string;
  cvss: number;
  fingerprint: string;
  evidenceHash: string;
};

export function makeFindingRepo(db: Queryable) {
  return {
    async insertNormalizedFinding(row: NormalizedFindingInsert) {
      await db.query(
        `insert into findings_normalized (id, asset_id, vuln_key, severity, cvss, fingerprint, evidence_hash)
         values ($1, $2, $3, $4, $5, $6, $7)
         on conflict (fingerprint) do nothing`,
        [row.id, row.assetId, row.vulnKey, row.severity, row.cvss, row.fingerprint, row.evidenceHash],
      );
    },
  };
}
