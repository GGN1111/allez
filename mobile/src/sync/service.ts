import { ApiError, sync as postChanges } from '@allez/api-client';
import { addNetworkStateListener } from 'expo-network';
import { randomUUID } from 'expo-crypto';
import { deleteDatabaseSync, openDatabaseSync } from 'expo-sqlite';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { getSession, signOut } from '../auth/session';
import { refreshCatalog } from '../db/catalog';
import { LogStore } from '../db/LogStore';
import { SyncEngine } from './SyncEngine';

export type SyncState = 'idle' | 'syncing' | 'offline' | 'failed';

/**
 * Every user has their own database file. Someone else signing in on this phone can then never see, upload
 * or lose the first user's entries.
 */
interface Account {
  userId: string;
  store: LogStore;
  engine: SyncEngine;
  close: () => void;
}

const fileFor = (userId: string) => `allez-${userId}.db`;
let account: Account | null = null;

export function openAccount(userId: string): Account {
  if (account?.userId === userId) return account;
  account?.close();

  const db = openDatabaseSync(fileFor(userId));
  db.execSync('PRAGMA journal_mode = WAL');
  const store = new LogStore(db, randomUUID);
  const engine = new SyncEngine(store, (request) => {
    // Requests carry the current user's token, so never send one user's entries as another.
    const session = getSession();
    if (session.status !== 'signedIn' || session.user.id !== userId) throw new Error('The user has changed.');
    return postChanges(request);
  });
  account = { userId, store, engine, close: () => db.closeSync() };
  return account;
}

let state: SyncState = 'idle';
const listeners = new Set<() => void>();

function setState(next: SyncState) {
  state = next;
  for (const listener of listeners) listener();
}

export const useSyncState = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );

let running: Promise<boolean> | null = null;

/** Never throws: the result shows in the sync state. Entries stay on the phone until a sync succeeds. */
export function syncNow({ manual = false } = {}): Promise<boolean> {
  running ??= run(manual).finally(() => {
    running = null;
  });
  return running;
}

async function run(manual: boolean): Promise<boolean> {
  const session = getSession();
  if (session.status !== 'signedIn' || session.expired) return false;
  const { store, engine } = openAccount(session.user.id);
  setState('syncing');
  try {
    await engine.sync();
    store.saveSetting('syncedAt', Date.now());
    await refreshCatalog(store, session.user.homeGymId, manual);
    setState('idle');
    return true;
  } catch (error) {
    setState(error instanceof ApiError ? 'failed' : 'offline');
    return false;
  }
}

/** Waits for a running sync, so that switching users cannot mix up their tokens or close a database in use. */
export async function settleSync() {
  await running;
}

/** Deletes this user's entries from the phone. */
export async function signOutAndForget(userId: string) {
  await settleSync();
  await signOut();
  if (account?.userId === userId) {
    account.close();
    account = null;
  }
  deleteDatabaseSync(fileFor(userId));
  setState('idle');
}

const EDIT_DELAY = 2_000;

/** Syncs at start, when the app comes back, when the connection returns, and shortly after each edit. */
export function startAutoSync(store: LogStore) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const soon = () => {
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), EDIT_DELAY);
  };
  void syncNow();
  const stopEdits = store.subscribeEdits(soon);
  const app = AppState.addEventListener('change', (next) => {
    if (next === 'active') void syncNow();
  });
  const network = addNetworkStateListener(({ isConnected }) => {
    if (isConnected) soon();
  });
  return () => {
    clearTimeout(timer);
    stopEdits();
    app.remove();
    network.remove();
  };
}
