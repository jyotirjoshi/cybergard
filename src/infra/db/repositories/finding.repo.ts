type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;
};

type NormalizedFindingInsert = {
  id: string;
  assetId: string;
  vulnKey: string;
  severity: string;
  cvss: number;
  location: string;
  evidenceHash: string;
};

function composeFingerprint(input: Pick<NormalizedFindingInsert, "assetId" | "vulnKey" | "location" | "evidenceHash">) {
  return `${input.assetId}${input.vulnKey}${input.location}${input.evidenceHash}`;
}

export function makeFindingRepo(db: Queryable) {
  return {
    async insertNormalizedFinding(row: NormalizedFindingInsert) {
      const fingerprint = composeFingerprint(row);
      await db.query(
        `insert into findings_normalized (id, asset_id, vuln_key, severity, cvss, location, fingerprint, evidence_hash)
         values ($1, $2, $3, $4, $5, $6, $7, $8)
         on conflict (fingerprint) do nothing`,
        [row.id, row.assetId, row.vulnKey, row.severity, row.cvss, row.location, fingerprint, row.evidenceHash],
      );
    },
  };
}
