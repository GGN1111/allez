import { ApiError, type AuthResponse, configureApi, logout, refresh, type UserInfo } from '@allez/api-client';
import { useSyncExternalStore } from 'react';

export type Session =
  | { status: 'loading' }
  | { status: 'offline' }
  | { status: 'anonymous' }
  | { status: 'signedIn'; user: UserInfo };

/**
 * The access token lives only in this module's memory, so injected scripts find nothing in storage.
 * After a reload, the HttpOnly refresh cookie restores the session.
 */
let accessToken: string | null = null;
let session: Session = { status: 'loading' };
let refreshing: Promise<string | null> | null = null;
const listeners = new Set<() => void>();

function setSession(next: Session) {
  session = next;
  for (const listener of listeners) listener();
}

export function signIn(auth: AuthResponse) {
  accessToken = auth.accessToken;
  setSession({ status: 'signedIn', user: auth.user });
}

export const updateUser = (user: UserInfo) => setSession({ status: 'signedIn', user });

function clear() {
  accessToken = null;
  setSession({ status: 'anonymous' });
}

export async function signOut() {
  try {
    await logout();
  } finally {
    clear();
  }
}

/**
 * Refresh tokens work once, so refreshes must not overlap: calls in this tab share one request,
 * and the lock makes other tabs wait for the new cookie.
 */
export function refreshSession(): Promise<string | null> {
  refreshing ??= withLock(async () => {
    try {
      signIn(await refresh());
      return accessToken;
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      clear();
      return null;
    }
  }).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

function withLock<T>(action: () => Promise<T>): Promise<T> {
  // Browsers offer locks only on https and localhost.
  return 'locks' in navigator ? navigator.locks.request('allez-refresh', action) : action();
}

/** Called once at startup. A server that is down must not look like being signed out. */
export async function restoreSession() {
  setSession({ status: 'loading' });
  try {
    await refreshSession();
  } catch {
    setSession({ status: 'offline' });
  }
}

export function useSession() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => session,
  );
}

/** For pages behind a guard, where a user is certain to exist. */
export function useUser(): UserInfo {
  const current = useSession();
  if (current.status !== 'signedIn') throw new Error('useUser needs a signed-in session.');
  return current.user;
}

export const isAdmin = (user: UserInfo) => user.roles.includes('Admin');

configureApi({
  // Tells the API to deliver the refresh token as a cookie.
  headers: { 'X-Client': 'web' },
  getAccessToken: () => accessToken,
  refreshAccessToken: refreshSession,
});
