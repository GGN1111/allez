import { beforeEach, expect, it, vi } from 'vitest';

const phone = new Map<string, string>();
vi.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK: 0,
  getItemAsync: async (key: string) => phone.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void phone.set(key, value),
  deleteItemAsync: async (key: string) => void phone.delete(key),
}));
vi.mock('expo-constants', () => ({ default: { expoConfig: { hostUri: 'phone.test:8081' } } }));

const USER = { id: '1', email: 'alex@example.com', displayName: 'Alex', roles: ['User'] };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

/** Like the server: a refresh token works once, and each refresh replaces the access token. */
function fakeApi() {
  const api = { version: 1, refreshes: 0, revoked: false, down: false };
  const tokens = () => ({ user: USER, accessToken: `a${api.version}`, accessTokenExpiresAt: '', refreshToken: `r${api.version}` });
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    await Promise.resolve();
    if (api.down) throw new TypeError('Network request failed');
    if (url.endsWith('/auth/logout')) return new Response(null, { status: 204 });
    if (url.endsWith('/auth/refresh')) {
      api.refreshes++;
      const { refreshToken } = JSON.parse(init.body as string) as { refreshToken: string };
      if (api.revoked || refreshToken !== `r${api.version}`) return json(401, {});
      api.version++;
      return json(200, tokens());
    }
    return new Headers(init.headers).get('Authorization') === `Bearer a${api.version}` ? json(200, []) : json(401, {});
  });
  return { api, tokens };
}

// Fresh modules stand for a restarted app. Only the secure storage remains.
async function startApp() {
  vi.resetModules();
  const app = { ...(await import('@allez/api-client')), ...(await import('./session')) };
  await app.restoreSession();
  return app;
}

beforeEach(() => phone.clear());

it('stays signed in after a restart without a connection', async () => {
  const { api, tokens } = fakeApi();
  await (await startApp()).signIn(tokens());
  api.down = true;
  expect((await startApp()).getSession()).toEqual({ status: 'signedIn', user: USER, expired: false });
});

it('refreshes once for simultaneous requests, and keeps the new token for the next start', async () => {
  const { api, tokens } = fakeApi();
  const app = await startApp();
  await app.signIn({ ...tokens(), accessToken: 'old' });
  await Promise.all([app.getGyms(), app.getExercises()]);
  expect(api.refreshes).toBe(1);
  await (await startApp()).getGyms();
  expect(api.refreshes).toBe(1);
});

it('keeps the user when the session has expired, but asks to sign in again', async () => {
  const { api, tokens } = fakeApi();
  const app = await startApp();
  await app.signIn({ ...tokens(), accessToken: 'old' });
  api.revoked = true;
  await expect(app.getGyms()).rejects.toMatchObject({ status: 401 });
  expect(app.getSession()).toEqual({ status: 'signedIn', user: USER, expired: true });
});

it('does not end the session when the connection drops during a refresh', async () => {
  const { api, tokens } = fakeApi();
  const app = await startApp();
  await app.signIn({ ...tokens(), accessToken: 'old' });
  api.down = true;
  await expect(app.getGyms()).rejects.toThrow('Network');
  expect(app.getSession()).toMatchObject({ expired: false });
});

it('signs out offline and leaves no token behind', async () => {
  const { api, tokens } = fakeApi();
  const app = await startApp();
  await app.signIn(tokens());
  api.down = true;
  await app.signOut();
  expect(app.getSession()).toEqual({ status: 'signedOut' });
  expect(phone.size).toBe(0);
});
