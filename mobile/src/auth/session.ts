import { ApiError, type AuthResponse, configureApi, logout, refresh, type UserInfo } from '@allez/api-client';
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { API_ORIGIN } from '../lib/config';

export type Session =
  | { status: 'loading' }
  | { status: 'signedOut' }
  /** With "expired", the user can keep logging on the phone, but must sign in again to sync. */
  | { status: 'signedIn'; user: UserInfo; expired: boolean };

interface Stored {
  user: UserInfo;
  accessToken: string | null;
  refreshToken: string | null;
}

const KEY = 'session';
// Readable while the phone is locked, so that background sync works.
const OPTIONS = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };

let stored: Stored | null = null;
let session: Session = { status: 'loading' };
let refreshing: Promise<string | null> | null = null;
const listeners = new Set<() => void>();

export const getSession = () => session;

export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useSession = () => useSyncExternalStore(subscribeSession, getSession);

/** For screens behind the sign-in guard. */
export function useUser(): UserInfo {
  const current = useSession();
  if (current.status !== 'signedIn') throw new Error('useUser needs a signed-in session.');
  return current.user;
}

async function save(next: Stored | null) {
  stored = next;
  // Written before anyone uses the new tokens: each refresh token works only once.
  if (next) await SecureStore.setItemAsync(KEY, JSON.stringify(next), OPTIONS);
  else await SecureStore.deleteItemAsync(KEY, OPTIONS);
  session = next
    ? { status: 'signedIn', user: next.user, expired: next.refreshToken === null }
    : { status: 'signedOut' };
  for (const listener of listeners) listener();
}

/** Needs no connection: the user stays signed in while offline. */
export async function restoreSession() {
  if (session.status !== 'loading') return;
  const value = await SecureStore.getItemAsync(KEY, OPTIONS);
  await save(value ? (JSON.parse(value) as Stored) : null);
}

export const signIn = ({ user, accessToken, refreshToken }: AuthResponse) =>
  save({ user, accessToken, refreshToken: refreshToken ?? null });

export async function updateUser(user: UserInfo) {
  if (stored) await save({ ...stored, user });
}

export async function signOut() {
  const refreshToken = stored?.refreshToken;
  await save(null);
  // Signing out must also work offline. The token then simply expires on the server.
  if (refreshToken) await logout({ refreshToken }).catch(() => undefined);
}

/** Calls made at the same time share one request, because a refresh token works only once. */
function refreshSession(): Promise<string | null> {
  refreshing ??= doRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function doRefresh() {
  const before = stored;
  if (!before?.refreshToken) return null;
  try {
    const auth = await refresh({ refreshToken: before.refreshToken });
    if (stored !== before) return null; // signed out meanwhile
    await signIn(auth);
    return auth.accessToken;
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    if (stored === before) await save({ ...before, accessToken: null, refreshToken: null });
    return null;
  }
}

configureApi({
  baseUrl: API_ORIGIN,
  getAccessToken: () => stored?.accessToken ?? null,
  refreshAccessToken: refreshSession,
});
