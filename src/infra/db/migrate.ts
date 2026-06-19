import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadEnv } from "../../config/env.js";
import { makePgPool } from "./client.js";

type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Array<{ version: string }> }>;
};

type MigrationOptions = {
  migrationsDir?: string;
};

type MigrationRunResult = {
  applied: string[];
  skipped: string[];
};

async function ensureMigrationsTable(db: Queryable): Promise<void> {
  await db.query(
    `create table if not exists schema_migrations (
       version text primary key,
       applied_at timestamptz not null default now()
     )`,
  );
}

async function withMigrationLock<T>(db: Queryable, fn: () => Promise<T>): Promise<T> {
  const lockKey = 920_261_583;
  await db.query("select pg_advisory_lock($1)", [lockKey]);
  try {
    return await fn();
  } finally {
    await db.query("select pg_advisory_unlock($1)", [lockKey]);
  }
}

function defaultMigrationsDir(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  return join(here, "migrations");
}

async function listSqlMigrations(migrationsDir: string): Promise<string[]> {
  const entries = await readdir(migrationsDir, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".sql"))
    .map((entry) => entry.name)
    .sort();
}

export async function runMigrations(db: Queryable, options: MigrationOptions = {}): Promise<MigrationRunResult> {
  const migrationsDir = options.migrationsDir ?? defaultMigrationsDir();
  const applied: string[] = [];
  const skipped: string[] = [];

  return withMigrationLock(db, async () => {
    await ensureMigrationsTable(db);
    const files = await listSqlMigrations(migrationsDir);

    const existing = await db.query("select version from schema_migrations order by version");
    const appliedSet = new Set(existing.rows.map((row) => row.version));

    for (const file of files) {
      if (appliedSet.has(file)) {
        skipped.push(file);
        continue;
      }

      const sql = await readFile(join(migrationsDir, file), "utf8");

      await db.query("begin");
      try {
        await db.query(sql);
        await db.query("insert into schema_migrations (version) values ($1)", [file]);
        await db.query("commit");
      } catch (error) {
        await db.query("rollback");
        throw error;
      }

      applied.push(file);
      appliedSet.add(file);
    }

    return { applied, skipped };
  });
}

async function main() {
  const env = loadEnv(process.env);
  const pool = makePgPool(env);
  try {
    const result = await runMigrations(pool as unknown as Queryable);
    console.log(
      `migrations complete: applied=${result.applied.length} skipped=${result.skipped.length} dir=${defaultMigrationsDir()}`,
    );
  } finally {
    await pool.end();
  }
}

const isDirectRun =
  typeof process.argv[1] === "string" && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
