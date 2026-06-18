type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;
};

export type AuditEventInsert = {
  id: string;
  runId: string | null;
  actor: string;
  action: string;
  payload: unknown;
  chainHash: string;
};

export function makeAuditRepo(db: Queryable) {
  return {
    async insertAuditEvent(event: AuditEventInsert) {
      await db.query(
        `insert into audit_events (id, run_id, actor, action, payload, chain_hash)
         values ($1, $2, $3, $4, $5, $6)`,
        [event.id, event.runId, event.actor, event.action, JSON.stringify(event.payload), event.chainHash],
      );
    },
  };
}
