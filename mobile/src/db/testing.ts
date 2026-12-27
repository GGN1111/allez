import { DatabaseSync } from 'node:sqlite';
import { LogStore } from './LogStore';
import type { Database } from './schema';

/** A real SQLite database in memory, with the same methods as expo-sqlite. */
export function memoryDatabase(): Database {
  const db = new DatabaseSync(':memory:');
  return {
    execSync: (sql) => db.exec(sql),
    runSync: (sql, params) => db.prepare(sql).run(...params),
    getAllSync: <T>(sql: string, params: (string | number | null)[]) => db.prepare(sql).all(...params) as T[],
    getFirstSync: <T>(sql: string, params: (string | number | null)[]) =>
      (db.prepare(sql).get(...params) as T | undefined) ?? null,
    withTransactionSync: (task) => {
      db.exec('BEGIN');
      try {
        task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

/** A phone with its own database and a clock the test controls. */
export function testPhone() {
  const clock = { time: Date.now() - 60_000 };
  const db = memoryDatabase();
  const open = () => new LogStore(db, () => crypto.randomUUID(), () => clock.time);
  return { clock, open, store: open() };
}
