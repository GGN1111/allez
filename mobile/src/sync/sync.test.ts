import type { SyncChanges, SyncRequest, SyncResponse, SyncResult } from '@allez/api-client';
import { beforeEach, describe, expect, it } from 'vitest';
import type { LogStore } from '../db/LogStore';
import { testPhone } from '../db/testing';
import { SyncEngine } from './SyncEngine';

const SESSION = { localDate: '2026-12-27', gymId: null, durationMinutes: null, notes: null };
const climb = (sessionId: string, grade = 4) =>
  ({ sessionId, grade, attempts: 2, result: 'Redpoint', color: null, problemId: null, notes: null }) as const;

let store: LogStore;
let clock: { time: number };
let requests: SyncRequest[];
let answer: (request: SyncRequest) => Partial<SyncResponse> | Promise<Partial<SyncResponse>>;
let engine: SyncEngine;

const all = (changes: SyncChanges | null | undefined) => [
  ...(changes?.sessions ?? []),
  ...(changes?.workouts ?? []),
  ...(changes?.climbs ?? []),
  ...(changes?.workoutSets ?? []),
];
const accept = (request: SyncRequest): SyncResult[] =>
  all(request.changes).map(({ id }) => ({ id, status: 'Applied' }));

beforeEach(() => {
  ({ store, clock } = testPhone());
  requests = [];
  answer = (request) => ({ results: accept(request) });
  engine = new SyncEngine(store, async (request) => {
    requests.push(structuredClone(request));
    return { cursor: requests.length, results: [], changes: {}, ...(await answer(request)) };
  });
});

describe('the queue', () => {
  it('survives closing the app', () => {
    const phone = testPhone();
    phone.store.create('sessions', SESSION);
    expect(phone.open().count('pending')).toBe(1);
  });

  it('sends several offline edits of one entry as one change', async () => {
    const id = store.create('sessions', SESSION);
    store.update('sessions', id, { ...SESSION, notes: 'a' });
    store.update('sessions', id, { ...SESSION, notes: 'b' });

    await engine.sync();

    expect(all(requests[0]?.changes)).toHaveLength(1);
    expect(requests[0]?.changes?.sessions?.[0]?.data?.notes).toBe('b');
    expect(store.count('pending')).toBe(0);
  });

  it('keeps everything when the connection fails', async () => {
    store.create('sessions', SESSION);
    answer = () => Promise.reject(new TypeError('Network request failed'));
    await expect(engine.sync()).rejects.toThrow();
    expect(store.count('pending')).toBe(1);

    answer = (request) => ({ results: accept(request) });
    await engine.sync();
    expect(store.count('pending')).toBe(0);
  });

  it('splits a long queue and sends sessions before their climbs', async () => {
    const id = store.create('sessions', SESSION);
    for (let i = 0; i < 520; i++) store.create('climbs', climb(id));

    await engine.sync();

    expect(requests.map((r) => all(r.changes).length)).toEqual([500, 21]);
    expect(requests[0]?.changes?.sessions).toHaveLength(1);
    expect(requests.map((r) => r.cursor)).toEqual([0, 1]);
  });

  it('asks for news even when there is nothing to send', async () => {
    await engine.sync();
    expect(requests).toHaveLength(1);
  });

  it('shares one request between simultaneous calls', async () => {
    store.create('sessions', SESSION);
    await Promise.all([engine.sync(), engine.sync()]);
    expect(requests).toHaveLength(1);
  });
});

describe('edits during a sync', () => {
  it('are sent next instead of being marked as saved', async () => {
    const id = store.create('sessions', SESSION);
    answer = (request) => {
      if (requests.length === 1) store.update('sessions', id, { ...SESSION, notes: 'later' });
      return { results: accept(request) };
    };

    await engine.sync();

    expect(requests).toHaveLength(2);
    expect(requests[1]?.changes?.sessions?.[0]?.data?.notes).toBe('later');
    expect(store.get('sessions', id)).toMatchObject({ pending: false, data: { notes: 'later' } });
  });

  it('are not overwritten by the server copy of the earlier edit', async () => {
    const id = store.create('sessions', SESSION);
    answer = (request) => {
      if (requests.length > 1) return { results: accept(request) };
      store.update('sessions', id, { ...SESSION, notes: 'later' });
      return { results: accept(request), changes: { sessions: request.changes?.sessions } };
    };
    await engine.sync();
    expect(store.get('sessions', id)?.data.notes).toBe('later');
  });
});

describe('conflicts', () => {
  it('takes the server copy when the edit here was older', async () => {
    const id = store.create('sessions', SESSION);
    const newer = { id, clientUpdatedAt: new Date().toISOString(), deleted: false, data: { ...SESSION, notes: 'web' } };
    answer = () => ({ results: [{ id, status: 'Stale' }], changes: { sessions: [newer] } });
    await engine.sync();
    expect(store.get('sessions', id)).toMatchObject({ pending: false, data: { notes: 'web' } });
  });

  it('lets a deletion elsewhere win over an edit here, with its climbs', async () => {
    const id = store.create('sessions', SESSION);
    store.create('climbs', climb(id));
    answer = () => ({
      results: [{ id, status: 'Stale' }],
      changes: { sessions: [{ id, clientUpdatedAt: new Date().toISOString(), deleted: true }] },
    });
    await engine.sync();
    expect(store.get('sessions', id)).toBeNull();
    expect(store.count('pending')).toBe(0);
  });

  it('dates an edit after the version it replaces, even with a slow clock', () => {
    const id = store.create('sessions', SESSION);
    const before = store.nextBatch().sent[0]!.updatedAt;
    clock.time -= 3_600_000;
    store.update('sessions', id, { ...SESSION, notes: 'x' });
    expect(Date.parse(store.nextBatch().sent[0]!.updatedAt)).toBeGreaterThan(Date.parse(before));
  });
});

describe('deleting', () => {
  it('sends only the session, and removes it here once the server knows', async () => {
    const id = store.create('sessions', SESSION);
    store.create('climbs', climb(id));
    store.delete(id);
    expect(store.list('sessions', 10)).toEqual([]);

    await engine.sync();

    expect(all(requests[0]?.changes)).toEqual([
      { id, clientUpdatedAt: expect.any(String) as string, deleted: true, data: null },
    ]);
    expect(store.count('pending')).toBe(0);
  });
});

describe('refused entries', () => {
  it('stay on the phone, are not sent again until edited, and hold back their climbs', async () => {
    const id = store.create('sessions', SESSION);
    store.create('climbs', climb(id));
    answer = (request) => ({
      results: all(request.changes).map((c) =>
        c.id === id
          ? { id, status: 'Rejected', error: 'Invalid', message: 'This gym does not exist.' }
          : { id: c.id, status: 'Rejected', error: 'ParentMissing' },
      ),
    });
    await engine.sync();
    expect(store.get('sessions', id)?.error).toBe('This gym does not exist.');
    expect(store.children('climbs', id)).toHaveLength(1);

    await engine.sync();
    expect(all(requests.at(-1)?.changes)).toEqual([]);

    answer = (request) => ({ results: accept(request) });
    store.update('sessions', id, SESSION);
    await engine.sync();
    expect(all(requests.at(-1)?.changes)).toHaveLength(2);
    expect(store.count('pending') + store.count('refused')).toBe(0);
  });

  it('are dropped when their session was deleted elsewhere', async () => {
    const id = store.create('sessions', SESSION);
    await engine.sync();
    const climbId = store.create('climbs', climb(id));
    answer = () => ({ results: [{ id: climbId, status: 'Rejected', error: 'ParentMissing' }] });
    await engine.sync();
    expect(store.get('climbs', climbId)).toBeNull();
  });
});

it('keeps climbs in the order they were logged, after editing one', () => {
  const id = store.create('sessions', SESSION);
  const ids = [1, 2, 3].map((grade) => store.create('climbs', climb(id, grade)));
  store.update('climbs', ids[0]!, climb(id, 9));
  expect(store.children('climbs', id).map((c) => c.data.grade)).toEqual([9, 2, 3]);
});
