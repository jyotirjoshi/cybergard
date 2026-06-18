import type { Asset } from "../../../domain/models.js";

type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;
};

export function makeAssetRepo(db: Queryable) {
  return {
    async upsertAssets(assets: Asset[]) {
      for (const asset of assets) {
        await db.query(
          `insert into assets (id, kind, value, criticality)
           values ($1, $2, $3, $4)
           on conflict (id) do update
           set kind = excluded.kind, value = excluded.value, criticality = excluded.criticality, last_seen_at = now()`,
          [asset.id, asset.kind, asset.value, asset.criticality],
        );
      }
      return assets.length;
    },
  };
}
