/// <reference types="node" />
// A real SQLite database for tests (Node's built-in SQLite), with the same async methods
// the app uses from expo-sqlite. So the tests run the app's real SQL and migrations.
import { DatabaseSync } from 'node:sqlite';
import type { Db } from '@/db/queries';

type Param = string | number | null;

export function openTestDb(): Db & { raw: DatabaseSync } {
  const raw = new DatabaseSync(':memory:');
  const flat = (params: unknown[]) => (params.length === 1 && Array.isArray(params[0]) ? params[0] : params) as Param[];
  const db = {
    raw,
    async execAsync(sql: string) {
      raw.exec(sql);
    },
    async getFirstAsync<T>(sql: string, ...params: unknown[]) {
      return (raw.prepare(sql).get(...flat(params)) ?? null) as T | null;
    },
    async getAllAsync<T>(sql: string, ...params: unknown[]) {
      return raw.prepare(sql).all(...flat(params)) as T[];
    },
    async runAsync(sql: string, ...params: unknown[]) {
      const r = raw.prepare(sql).run(...flat(params));
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    async withTransactionAsync(fn: () => Promise<void>) {
      raw.exec('BEGIN');
      try {
        await fn();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return db as unknown as Db & { raw: DatabaseSync };
}
