import type {
  ClimbData,
  SessionData,
  SyncChanges,
  SyncResponse,
  SyncResult,
  WorkoutData,
  WorkoutSetData,
} from '@allez/api-client';
import { type Database, migrate } from './schema';

/** What the user logs. The names match the lists in the sync API. */
export interface LogData {
  sessions: SessionData;
  climbs: ClimbData;
  workouts: WorkoutData;
  workoutSets: WorkoutSetData;
}
export type Kind = keyof LogData;

export interface Log<K extends Kind> {
  id: string;
  data: LogData[K];
  pending: boolean;
  error: string | null;
}

interface Row {
  id: string;
  kind: Kind;
  parent_id: string | null;
  data: string | null;
  updated_at: string;
  deleted: number;
  pending: number;
  error: string | null;
}

/** A pending edit as it was sent, to recognise edits made while the request was under way. */
export interface Sent {
  id: string;
  updatedAt: string;
}

const KINDS: Kind[] = ['sessions', 'workouts', 'climbs', 'workoutSets'];

const EDITORS = {
  sessions: { label: 'Session', path: (id: string) => `/edit-session/${id}` as const },
  climbs: { label: 'Climb', path: (id: string) => `/climb/${id}` as const },
  workouts: { label: 'Workout', path: (id: string) => `/edit-workout/${id}` as const },
  workoutSets: { label: 'Set', path: (id: string) => `/set/${id}` as const },
};

/** The server's limit for one request. */
export const BATCH_SIZE = 500;

/**
 * Everything the user logged, on the device. The screens read and write only here, so they work the same
 * with or without a connection. A row marked "pending" is the sync queue: however often it is edited
 * offline, only its latest state is sent.
 */
export class LogStore {
  private readonly listeners = new Set<() => void>();
  private readonly editListeners = new Set<() => void>();
  private version = 0;

  constructor(
    private readonly db: Database,
    private readonly newId: () => string,
    private readonly now: () => number = Date.now,
  ) {
    migrate(db);
  }

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Called for the user's own edits only, not for what a sync brings in. */
  subscribeEdits(listener: () => void) {
    this.editListeners.add(listener);
    return () => this.editListeners.delete(listener);
  }

  /** Goes up with every change, so screens know when to read again. */
  readonly getVersion = () => this.version;

  private changed() {
    this.version++;
    for (const listener of this.listeners) listener();
  }

  private edited() {
    this.changed();
    for (const listener of this.editListeners) listener();
  }

  // Reading

  get<K extends Kind>(kind: K, id: string): Log<K> | null {
    const row = this.db.getFirstSync<Row>('SELECT * FROM logs WHERE id = ? AND kind = ? AND deleted = 0', [id, kind]);
    return row && toLog<K>(row);
  }

  /** Newest day first. */
  list<K extends 'sessions' | 'workouts'>(kind: K, limit: number): Log<K>[] {
    return this.db
      .getAllSync<Row>(
        `SELECT * FROM logs WHERE kind = ? AND deleted = 0
         ORDER BY data ->> 'localDate' DESC, rowid DESC LIMIT ?`,
        [kind, limit],
      )
      .map(toLog<K>);
  }

  /** In the order they were logged. */
  children<K extends 'climbs' | 'workoutSets'>(kind: K, parentId: string): Log<K>[] {
    return this.db
      .getAllSync<Row>(
        `SELECT * FROM logs WHERE kind = ? AND parent_id = ? AND deleted = 0
         ORDER BY data ->> 'position', rowid`,
        [kind, parentId],
      )
      .map(toLog<K>);
  }

  climbsOnProblem(problemId: string): Log<'climbs'>[] {
    return this.db
      .getAllSync<Row>(
        `SELECT * FROM logs WHERE kind = 'climbs' AND deleted = 0 AND data ->> 'problemId' = ? ORDER BY rowid DESC`,
        [problemId],
      )
      .map(toLog<'climbs'>);
  }

  /** Entries the server refused, with the screen where the user can correct them. */
  refused() {
    return this.db.getAllSync<Row>('SELECT * FROM logs WHERE error IS NOT NULL', []).map((row) => {
      const { localDate } = JSON.parse(row.data ?? '{}') as { localDate?: string };
      return { id: row.id, error: row.error, date: localDate, ...EDITORS[row.kind], href: EDITORS[row.kind].path(row.id) };
    });
  }

  count(filter: 'pending' | 'refused'): number {
    const where = filter === 'pending' ? 'pending = 1' : 'error IS NOT NULL';
    return this.db.getFirstSync<{ n: number }>(`SELECT count(*) AS n FROM logs WHERE ${where}`, [])?.n ?? 0;
  }

  // Writing

  create<K extends Kind>(kind: K, data: LogData[K]): string {
    const id = this.newId();
    this.write({ id, kind, parent_id: parentOf(data), data: JSON.stringify(data), deleted: 0 }, null);
    this.edited();
    return id;
  }

  update<K extends Kind>(kind: K, id: string, data: LogData[K]) {
    const current = this.row(id);
    if (!current || current.deleted) return; // deleted elsewhere while the form was open
    this.write({ id, kind, parent_id: parentOf(data), data: JSON.stringify(data), deleted: 0 }, current);
    this.edited();
  }

  delete(id: string) {
    const current = this.row(id);
    if (!current || current.deleted) return;
    this.db.withTransactionSync(() => {
      this.write({ ...current, data: null, deleted: 1 }, current);
      // The server deletes the children too, so they need no entry of their own.
      this.db.runSync('DELETE FROM logs WHERE parent_id = ?', [id]);
    });
    this.edited();
  }

  private write(row: Pick<Row, 'id' | 'kind' | 'parent_id' | 'data' | 'deleted'>, previous: Row | null) {
    // An edit must be newer than the version it replaces, even if this phone's clock is behind.
    const time = Math.max(this.now(), previous ? Date.parse(previous.updated_at) + 1 : 0);
    this.put({ ...row, updated_at: new Date(time).toISOString(), pending: 1, error: null });
  }

  private put(row: Row) {
    // An upsert keeps the rowid, and with it the order in which things were logged.
    this.db.runSync(
      `INSERT INTO logs (id, kind, parent_id, data, updated_at, deleted, pending, error) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET parent_id = excluded.parent_id, data = excluded.data,
         updated_at = excluded.updated_at, deleted = excluded.deleted, pending = excluded.pending, error = excluded.error`,
      [row.id, row.kind, row.parent_id, row.data, row.updated_at, row.deleted, row.pending, row.error],
    );
  }

  private row(id: string) {
    return this.db.getFirstSync<Row>('SELECT * FROM logs WHERE id = ?', [id]);
  }

  // Syncing

  get cursor() {
    return this.getSetting<number>('cursor') ?? 0;
  }

  /** The next edits to send. Parents come first, because the server refuses a climb whose session it does not know. */
  nextBatch(): { changes: SyncChanges; sent: Sent[] } {
    const rows = this.db.getAllSync<Row>(
      `SELECT * FROM logs AS log
       WHERE pending = 1 AND error IS NULL
         AND NOT EXISTS (SELECT 1 FROM logs AS parent WHERE parent.id = log.parent_id AND parent.error IS NOT NULL)
       ORDER BY kind IN ('climbs', 'workoutSets'), rowid LIMIT ?`,
      [BATCH_SIZE],
    );
    const changes: Record<Kind, unknown[]> = { sessions: [], climbs: [], workouts: [], workoutSets: [] };
    for (const row of rows)
      changes[row.kind].push({
        id: row.id,
        clientUpdatedAt: row.updated_at,
        deleted: row.deleted === 1,
        data: row.data === null ? null : JSON.parse(row.data),
      });
    return { changes: changes as SyncChanges, sent: rows.map((r) => ({ id: r.id, updatedAt: r.updated_at })) };
  }

  /** Saves the server's answer and the new cursor together, so a crash can never lose one of them. */
  applyResponse(response: SyncResponse, sent: Sent[]) {
    const sentAt = new Map(sent.map((s) => [s.id, s.updatedAt]));
    this.db.withTransactionSync(() => {
      for (const result of response.results) this.applyResult(result, sentAt.get(result.id));
      for (const kind of KINDS)
        for (const change of response.changes[kind] ?? []) {
          // A deletion always wins. Otherwise an edit that is still waiting stays: the server compares it next time.
          if (change.deleted) this.remove(change.id);
          else if (change.data && !this.row(change.id)?.pending)
            this.put({
              id: change.id,
              kind,
              parent_id: parentOf(change.data),
              data: JSON.stringify(change.data),
              updated_at: change.clientUpdatedAt,
              deleted: 0,
              pending: 0,
              error: null,
            });
        }
      this.setSetting('cursor', response.cursor);
    });
    this.changed();
  }

  private applyResult({ id, status, error, message }: SyncResult, sentAt: string | undefined) {
    const row = this.row(id);
    if (!row || row.updated_at !== sentAt) return; // edited again meanwhile, so it stays in the queue

    if (status !== 'Rejected') {
      if (row.deleted) this.remove(id);
      else this.db.runSync('UPDATE logs SET pending = 0 WHERE id = ?', [id]);
    } else if (error === 'ParentMissing') {
      // Its session was deleted elsewhere. But if the session is only waiting to be fixed, the climb waits with it.
      const parent = row.parent_id && this.row(row.parent_id);
      if (!parent || !parent.pending) this.remove(id);
    } else {
      this.db.runSync('UPDATE logs SET error = ? WHERE id = ?', [message ?? 'The server refused this entry.', id]);
    }
  }

  private remove(id: string) {
    this.db.runSync('DELETE FROM logs WHERE id = ? OR parent_id = ?', [id, id]);
  }

  // Settings and downloaded lists

  getSetting<T>(key: string): T | null {
    const row = this.db.getFirstSync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
    return row && (JSON.parse(row.value) as T);
  }

  private setSetting(key: string, value: unknown) {
    this.db.runSync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, JSON.stringify(value)]);
  }

  saveSetting(key: string, value: unknown) {
    this.setSetting(key, value);
    this.changed();
  }
}

const toLog = <K extends Kind>(row: Row): Log<K> => ({
  id: row.id,
  data: JSON.parse(row.data ?? 'null') as LogData[K],
  pending: row.pending === 1,
  error: row.error,
});

function parentOf(data: LogData[Kind]): string | null {
  if ('sessionId' in data) return data.sessionId;
  if ('workoutId' in data) return data.workoutId;
  return null;
}
