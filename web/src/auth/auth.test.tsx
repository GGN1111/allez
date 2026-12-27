import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const USER = { id: '1', email: 'alex@example.com', displayName: 'Alex', roles: ['User'] };
const ADMIN = { ...USER, roles: ['Admin'] };

/** A small stand-in for the API, where every refresh token works once and issues the next access token. */
function fakeApi({ user = USER, signedIn = true } = {}) {
  const state = { version: 0, refreshes: 0, signedIn, down: false, calls: [] as string[] };
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
  const auth = () => json(200, { accessToken: `token-${++state.version}`, accessTokenExpiresAt: '', user });

  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    state.calls.push(url);
    await Promise.resolve();
    if (state.down) throw new TypeError('Failed to fetch');
    if (url.endsWith('/auth/refresh')) {
      state.refreshes++;
      return state.signedIn ? auth() : json(401, { detail: 'No session.' });
    }
    if (url.endsWith('/auth/login')) return auth();
    if (url.endsWith('/auth/logout')) return new Response(null, { status: 204 });
    const token = new Headers(init.headers).get('Authorization');
    return token === `Bearer token-${state.version}` ? json(200, []) : json(401, {});
  });
  return state;
}

// The session lives in module state, so each test loads fresh modules.
async function load() {
  const session = await import('./session');
  const guards = await import('./guards');
  const { LoginPage } = await import('./AuthPages');
  const api = await import('@allez/api-client');
  return { ...session, ...guards, ...api, LoginPage };
}

function open(app: Awaited<ReturnType<typeof load>>, path: string) {
  const router = createMemoryRouter(
    [
      { path: '/login', element: <app.LoginPage /> },
      {
        element: <app.RequireSignIn />,
        children: [
          { path: '/', element: <p>Dashboard</p> },
          { path: '/p/:code', element: <p>Problem</p> },
          { element: <app.RequireAdmin />, children: [{ path: '/admin', element: <p>Portal</p> }] },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

beforeEach(() => vi.resetModules());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('restores the session after a reload', async () => {
  fakeApi();
  const app = await load();
  open(app, '/');
  void app.restoreSession();
  expect(await screen.findByText('Dashboard')).toBeTruthy();
});

it('sends visitors to sign in, then back to the scanned problem', async () => {
  fakeApi({ signedIn: false });
  const app = await load();
  const router = open(app, '/p/ABC23456');
  void app.restoreSession();

  await userEvent.type(await screen.findByLabelText('Email'), 'alex@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'correct horse');
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

  expect(await screen.findByText('Problem')).toBeTruthy();
  expect(router.state.location.pathname).toBe('/p/ABC23456');
});

it('does not sign anyone out because the server is down', async () => {
  const api = fakeApi();
  api.down = true;
  const app = await load();
  open(app, '/');
  void app.restoreSession();
  const retry = await screen.findByRole('button', { name: 'Try again' });

  api.down = false;
  await userEvent.click(retry);

  expect(await screen.findByText('Dashboard')).toBeTruthy();
});

it.each([
  [USER, 'Staff only'],
  [ADMIN, 'Portal'],
])('shows the admin portal only to admins', async (user, expected) => {
  fakeApi({ user });
  const app = await load();
  open(app, '/admin');
  void app.restoreSession();
  expect(await screen.findByText(expected)).toBeTruthy();
});

it('refreshes once when several requests find the token expired', async () => {
  const api = fakeApi();
  const app = await load();
  await app.restoreSession();
  api.version++; // the server no longer accepts the current token

  await Promise.all([app.getGyms(), app.getExercises(), app.getGyms()]);

  expect(api.refreshes).toBe(2); // one at startup, one for all three requests
});

it('ends the session when the refresh is refused, without retrying forever', async () => {
  const api = fakeApi();
  const app = await load();
  open(app, '/');
  await app.restoreSession();
  api.version++;
  api.signedIn = false;

  await expect(app.getGyms()).rejects.toMatchObject({ status: 401 });

  expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeTruthy();
  expect(api.calls.filter((url) => url.endsWith('/gyms'))).toHaveLength(1);
});
