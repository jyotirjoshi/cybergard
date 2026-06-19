import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runMigrations } from "../../../src/infra/db/migrate";

type FakeDb = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Array<{ version: string }> }>;
  calls: Array<{ sql: string; params?: unknown[] }>;
  applied: Set<string>;
};

function makeFakeDb(): FakeDb {
  const calls: Array<{ sql: string; params?: unknown[] }> = [];
  const applied = new Set<string>();

  return {
    calls,
    applied,
    async query(sql: string, params?: unknown[]) {
      calls.push({ sql, params });

      if (sql.startsWith("select version from schema_migrations")) {
        return {
          rows: [...applied].sort().map((version) => ({ version })),
        };
      }

      if (sql.startsWith("insert into schema_migrations")) {
        const version = String(params?.[0] ?? "");
        if (version) {
          applied.add(version);
        }
        return { rows: [] };
      }

      return { rows: [] };
    },
  };
}

const tempDirs: string[] = [];

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await rm(dir, { recursive: true, force: true });
  }
});

describe("runMigrations", () => {
  it("applies SQL migrations in lexical order and tracks applied versions", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cg-migrations-"));
    tempDirs.push(dir);

    await writeFile(join(dir, "002_second.sql"), "select 2;");
    await writeFile(join(dir, "001_first.sql"), "select 1;");

    const db = makeFakeDb();
    const result = await runMigrations(db, { migrationsDir: dir });

    expect(result.applied).toEqual(["001_first.sql", "002_second.sql"]);
    expect(result.skipped).toEqual([]);
    expect(db.applied.has("001_first.sql")).toBe(true);
    expect(db.applied.has("002_second.sql")).toBe(true);
  });

  it("skips migrations already recorded in schema_migrations", async () => {
    const dir = await mkdtemp(join(tmpdir(), "cg-migrations-"));
    tempDirs.push(dir);

    await writeFile(join(dir, "001_first.sql"), "select 1;");
    await writeFile(join(dir, "002_second.sql"), "select 2;");

    const db = makeFakeDb();
    db.applied.add("001_first.sql");

    const result = await runMigrations(db, { migrationsDir: dir });

    expect(result.applied).toEqual(["002_second.sql"]);
    expect(result.skipped).toEqual(["001_first.sql"]);
  });
});
