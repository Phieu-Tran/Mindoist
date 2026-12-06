import { afterEach, it, expect, vi } from 'vitest';
import { renderHook, act, cleanup, waitFor } from '@testing-library/react';
import { useAuth } from './useAuth';
import { refreshAccessToken, clearTokens } from '../lib/auth-tokens';
import { installAuthFetch } from '../lib/install-auth-fetch';
const reply = (data: unknown) => ({ ok: true, json: async () => ({ success: true, data }) });
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('a late session restore cannot overwrite a new login', async () => {
  localStorage.setItem('token', 'old');
  let restore!: (value: unknown) => void;
  vi.stubGlobal('fetch', vi.fn().mockImplementationOnce(() => new Promise(resolve => { restore = resolve; }))
    .mockResolvedValueOnce(reply({ accessToken: 'new', user: { id: 'new-user' } })));
  const { result } = renderHook(() => useAuth());
  await act(async () => { await result.current.login({ email: 'new@example.test', password: 'password' }); });
  await act(async () => { restore(reply({ id: 'old-user' })); });
  expect(result.current.user?.id).toBe('new-user');
  expect(localStorage.getItem('token')).toBe('new');
});

it('logout clears the session while its network request is still pending', async () => {
  localStorage.setItem('token', 'old');
  let finish!: (value: unknown) => void;
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(reply({ id: 'old-user' }))
    .mockImplementationOnce(() => new Promise(resolve => { finish = resolve; })));
  const { result } = renderHook(() => useAuth());
  await waitFor(() => expect(result.current.user?.id).toBe('old-user'));
  let logout!: Promise<void>;
  act(() => { logout = result.current.logout(); });
  expect(result.current.user).toBeNull();
  expect(localStorage.getItem('token')).toBeNull();
  await act(async () => { finish(reply(null)); await logout; });
});


it('token refresh cannot restore a session after logout', async () => {
  localStorage.setItem('refreshToken', 'old-refresh');
  let finish!: (value: unknown) => void;
  vi.stubGlobal('fetch', vi.fn().mockImplementation(() => new Promise(resolve => { finish = resolve; })));
  const refresh = refreshAccessToken();
  clearTokens();
  finish(reply({ accessToken: 'old-access', refreshToken: 'rotated' }));
  expect(await refresh).toBeNull();
  expect(localStorage.getItem('token')).toBeNull();
});

// --- Instant session restore -------------------------------------------------
const jwt = (sub: string, expiresInSeconds: number) =>
  `h.${btoa(JSON.stringify({ sub, exp: Math.floor(Date.now() / 1000) + expiresInSeconds }))}.s`;
const USER_KEY = 'mindoist:session-user';

it('shows the cached profile at once, then confirms it with the server', async () => {
  localStorage.setItem('token', jwt('u1', 3600));
  localStorage.setItem(USER_KEY, JSON.stringify({ id: 'u1', name: 'Cached' }));
  let answer!: (value: unknown) => void;
  vi.stubGlobal('fetch', vi.fn().mockImplementationOnce(() => new Promise(resolve => { answer = resolve; })));
  const { result } = renderHook(() => useAuth());
  // Before /auth/me has answered.
  expect(result.current.loading).toBe(false);
  expect(result.current.user?.name).toBe('Cached');
  await act(async () => { answer(reply({ id: 'u1', name: 'Renamed' })); });
  expect(result.current.user?.name).toBe('Renamed');
  expect(JSON.parse(localStorage.getItem(USER_KEY)!).name).toBe('Renamed');
});

it('ends a cached session the server no longer accepts', async () => {
  localStorage.setItem('token', jwt('u1', 3600));
  localStorage.setItem(USER_KEY, JSON.stringify({ id: 'u1' }));
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ success: false }) }));
  const { result } = renderHook(() => useAuth());
  expect(result.current.user?.id).toBe('u1');
  await waitFor(() => expect(result.current.user).toBeNull());
  expect(localStorage.getItem('token')).toBeNull();
  expect(localStorage.getItem(USER_KEY)).toBeNull();
});

it('renews an expired access token once, before sending anything with it', async () => {
  const expired = jwt('u1', -60);
  const fresh = jwt('u1', 3600);
  localStorage.setItem('token', expired);
  localStorage.setItem('refreshToken', 'refresh-1');
  localStorage.setItem(USER_KEY, JSON.stringify({ id: 'u1' }));
  const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => (
    url === '/auth/refresh' ? reply({ accessToken: fresh, refreshToken: 'refresh-2' }) : reply({ id: 'u1' })
  ));
  vi.stubGlobal('fetch', fetchMock);
  installAuthFetch();
  const { result } = renderHook(() => useAuth());
  // The cached profile is on screen while the token is renewed.
  expect(result.current.user?.id).toBe('u1');
  // A list request made by the workspace in the meantime, with the same token.
  await act(async () => { await fetch('/tasks', { headers: { Authorization: `Bearer ${expired}` } }); });
  await waitFor(() => expect(fetchMock.mock.calls.some(call => call[0] === '/auth/me')).toBe(true));
  const sent = fetchMock.mock.calls.map(call => [call[0], new Headers((call[1] as RequestInit | undefined)?.headers).get('Authorization')]);
  expect(sent.filter(([url]) => url === '/auth/refresh')).toHaveLength(1);
  // Nothing went out with the expired token.
  expect(sent.filter(([url]) => url !== '/auth/refresh').every(([, auth]) => auth === `Bearer ${fresh}`)).toBe(true);
  expect(result.current.user?.id).toBe('u1');
  expect(localStorage.getItem('token')).toBe(fresh);
});

it('ends the session when an expired token cannot be renewed', async () => {
  localStorage.setItem('token', jwt('u1', -60));
  localStorage.setItem('refreshToken', 'revoked');
  localStorage.setItem(USER_KEY, JSON.stringify({ id: 'u1' }));
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 401, json: async () => ({ success: false }) })));
  installAuthFetch();
  const { result } = renderHook(() => useAuth());
  await waitFor(() => expect(result.current.user).toBeNull());
  expect(result.current.loading).toBe(false);
  expect(localStorage.getItem('token')).toBeNull();
  expect(localStorage.getItem(USER_KEY)).toBeNull();
});

it('keeps the session when the token was renewed while /auth/me was in flight', async () => {
  const old = jwt('u1', 3600);
  const renewed = jwt('u1', 7200);
  localStorage.setItem('token', old);
  vi.stubGlobal('fetch', vi.fn().mockImplementationOnce(async () => {
    // What the 401 retry wrapper does: store a renewed token, then answer.
    localStorage.setItem('token', renewed);
    return reply({ id: 'u1' });
  }));
  const { result } = renderHook(() => useAuth());
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.user?.id).toBe('u1');
});

it('logout forgets the cached profile', async () => {
  localStorage.setItem('token', jwt('u1', 3600));
  localStorage.setItem(USER_KEY, JSON.stringify({ id: 'u1' }));
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply({ id: 'u1' })));
  const { result } = renderHook(() => useAuth());
  await act(async () => { await result.current.logout(); });
  expect(result.current.user).toBeNull();
  expect(localStorage.getItem(USER_KEY)).toBeNull();
});

it('sends a request that still carries the expired token with the one already renewed', async () => {
  const expired = jwt('u1', -60);
  const renewed = jwt('u1', 3600);
  localStorage.setItem('token', renewed);
  localStorage.setItem('refreshToken', 'refresh-2');
  const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => reply([]));
  vi.stubGlobal('fetch', fetchMock);
  installAuthFetch();
  await fetch('/tasks', { headers: { Authorization: `Bearer ${expired}` } });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(new Headers(fetchMock.mock.calls[0][1]?.headers).get('Authorization')).toBe(`Bearer ${renewed}`);
});
