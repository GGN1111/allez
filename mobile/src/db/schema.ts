/** The part of expo-sqlite the app uses. Tests run the same code on Node's own SQLite. */
export interface Database {
  execSync(sql: string): void;
  runSync(sql: string, params: (string | number | null)[]): unknown;
  getAllSync<T>(sql: string, params: (string | number | null)[]): T[];
  getFirstSync<T>(sql: string, params: (string | number | null)[]): T | null;
  withTransactionSync(task: () => void): void;
}

// Never edit a released step. Add a new one.
const MIGRATIONS = [
  `CREATE TABLE logs (
     id         TEXT PRIMARY KEY NOT NULL,
     kind       TEXT NOT NULL,
     parent_id  TEXT,
     data       TEXT,                        -- JSON, as the API defines it. NULL when deleted.
     updated_at TEXT NOT NULL,               -- when the user made the edit
     deleted    INTEGER NOT NULL DEFAULT 0,
     pending    INTEGER NOT NULL DEFAULT 0,  -- 1 until the server has this edit
     error      TEXT                         -- why the server refused it, until the user edits it again
   ) STRICT;
   CREATE INDEX logs_kind ON logs (kind);
   CREATE INDEX logs_parent ON logs (parent_id);
   CREATE INDEX logs_pending ON logs (pending) WHERE pending = 1;
   CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL) STRICT;`,
];

export function migrate(db: Database) {
  const version = db.getFirstSync<{ user_version: number }>('PRAGMA user_version', [])?.user_version ?? 0;
  MIGRATIONS.slice(version).forEach((sql, i) => {
    db.withTransactionSync(() => {
      db.execSync(sql);
      db.execSync(`PRAGMA user_version = ${version + i + 1}`);
    });
  });
}
