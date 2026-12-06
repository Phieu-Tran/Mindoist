import type { User } from '@mindoist/shared/types';

/**
 * The signed-in user's profile, kept next to the tokens.
 *
 * Without it every page load waited for `GET /auth/me` before the workspace
 * could mount and ask for tasks - one full round trip (several when the API is
 * cold) during which the screen only said "Loading". With it the workspace
 * mounts at once and `/auth/me` runs in the background to confirm or end the
 * session.
 */
const USER_KEY = 'mindoist:session-user';

export function readCachedUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const user = JSON.parse(raw) as User | null;
    return user && typeof user.id === 'string' ? user : null;
  } catch {
    return null;
  }
}

export function writeCachedUser(user: User) {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Storage full or blocked: the next load simply waits for /auth/me again.
  }
}

export function clearCachedUser() {
  try {
    localStorage.removeItem(USER_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** True when both describe the same profile, so a refresh need not re-render. */
export function sameUser(a: User | null, b: User | null) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Whether an access token is past (or within `skewSeconds` of) its expiry.
 * A token that cannot be read is reported as not expired: the server decides.
 */
export function isAccessTokenExpired(token: string, skewSeconds = 30): boolean {
  try {
    const payload = token.split('.')[1];
    if (!payload) return false;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))) as { exp?: unknown };
    return typeof exp === 'number' && exp <= Date.now() / 1000 + skewSeconds;
  } catch {
    return false;
  }
}

/** The user id (`sub`) an access token was issued for, or null if unreadable. */
export function accessTokenSubject(token: string): string | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const { sub } = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))) as { sub?: unknown };
    return typeof sub === 'string' ? sub : null;
  } catch {
    return null;
  }
}
