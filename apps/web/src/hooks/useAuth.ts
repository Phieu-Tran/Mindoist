import { useState, useEffect, useCallback, useRef } from 'react';
import type { User, LoginRequest, RegisterRequest } from '@mindoist/shared/types';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  storeTokens,
} from '../lib/auth-tokens';
import {
  accessTokenSubject,
  clearCachedUser,
  readCachedUser,
  sameUser,
  writeCachedUser,
} from '../lib/session-cache';
import { clearQuerySnapshots } from '../lib/query-snapshot';

const API = '/auth';

function getToken() {
  return getAccessToken();
}

function consumeGoogleRedirectToken() {
  if (typeof window === 'undefined' || !window.location.hash) return null;
  const params = new URLSearchParams(window.location.hash.slice(1));
  const token = params.get('google_token');
  const refresh = params.get('google_refresh');
  if (token || params.has('google_error')) {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  }
  return token ? { token, refresh } : null;
}

/**
 * The profile to show before the server has answered: the one cached for the
 * stored session. Not on a Google redirect, which may be signing a different
 * account in.
 */
function initialUser(): User | null {
  if (!getToken()) return null;
  if (typeof window !== 'undefined' && window.location.hash.includes('google_')) return null;
  return readCachedUser();
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(initialUser);
  const [loading, setLoading] = useState(() => user === null);
  const version = useRef(0);

  const applyUser = useCallback((next: User) => {
    writeCachedUser(next);
    setUser(previous => (sameUser(previous, next) ? previous : next));
  }, []);

  const endSession = useCallback(() => {
    clearCachedUser();
    void clearQuerySnapshots();
    setUser(null);
  }, []);

  const fetchMe = useCallback(async () => {
    const requestVersion = ++version.current;
    const token = getToken();
    if (!token) {
      clearCachedUser();
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`${API}/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (requestVersion !== version.current) return;
      const current = getToken();
      if (!current) {
        // The token was refused and could not be renewed while this ran.
        endSession();
        return;
      }
      if (!res.ok) {
        // A persisted session is invalid only when the server says so.
        // Transient 5xx responses must not turn an outage into a logout.
        if (res.status === 401 || res.status === 403 || res.status === 404) {
          clearTokens();
          endSession();
        }
        return;
      }
      const body = await res.json();
      if (!body.success || requestVersion !== version.current) return;
      // The stored token may have been renewed while this request ran (an
      // expired or refused token is renewed). That is still this session, so the
      // answer counts - it used to be dropped, which showed the login page to
      // a signed-in user. A token for someone else is a different session.
      const stored = getToken();
      if (stored === token || (stored && accessTokenSubject(stored) === body.data?.id)) {
        applyUser(body.data);
      }
    } catch {
      // Navigation/reload can abort this request. Keep the persisted token so
      // the next mount can validate it instead of signing the user out.
    } finally {
      if (requestVersion === version.current) setLoading(false);
    }
  }, [applyUser, endSession]);

  useEffect(() => {
    const google = consumeGoogleRedirectToken();
    if (google) {
      storeTokens(google.token, google.refresh);
      // Possibly a different account from the one cached here.
      clearCachedUser();
    }
    fetchMe();
  }, [fetchMe]);

  const login = async (data: LoginRequest): Promise<string | null> => {
    const requestVersion = ++version.current;
    try {
    const res = await fetch(`${API}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const body = await res.json();
    if (requestVersion !== version.current) return null;
    if (!body.success) return body.error || 'Login failed';
    storeTokens(body.data.accessToken, body.data.refreshToken);
    writeCachedUser(body.data.user);
    setUser(body.data.user);
    return null;
    } catch { return 'Network error. Please try again.'; }
    finally { if (requestVersion === version.current) setLoading(false); }
  };

  const register = async (data: RegisterRequest): Promise<string | null> => {
    const requestVersion = ++version.current;
    try {
    const res = await fetch(`${API}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const body = await res.json();
    if (requestVersion !== version.current) return null;
    if (!body.success) return body.error || 'Registration failed';
    storeTokens(body.data.accessToken, body.data.refreshToken);
    writeCachedUser(body.data.user);
    setUser(body.data.user);
    return null;
    } catch { return 'Network error. Please try again.'; }
    finally { if (requestVersion === version.current) setLoading(false); }
  };

  const setPassword = async (password: string): Promise<string | null> => {
    const token = getToken();
    if (!token) return 'Missing session';
    const res = await fetch(`${API}/set-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ password }),
    });
    const body = await res.json();
    if (!body.success) return body.error || 'Password update failed';
    return null;
  };

  const completeOnboarding = async (data: {
    name: string;
    timeZone: string;
    password?: string;
  }): Promise<string | null> => {
    const token = getToken();
    if (!token) return 'Missing session';
    try {
      const res = await fetch(`${API}/complete-onboarding`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      const body = await res.json();
      if (!body.success) return body.error || 'Onboarding failed';
      writeCachedUser(body.data);
      setUser(body.data);
      return null;
    } catch {
      return 'Onboarding failed';
    }
  };

  const loginWithGoogle = async (): Promise<string | null> => {
    try {
      const res = await fetch(`${API}/google/url`);
      const body = await res.json();
      if (!body.success) return body.error || 'Google sign-in failed';
      window.location.assign(body.data.url);
      return null;
    } catch {
      return 'Google sign-in failed';
    }
  };

  const logout = async () => {
    const token = getToken();
    const refreshToken = getRefreshToken();
    ++version.current;
    clearTokens();
    endSession();
    setLoading(false);
    if (token) {
      // The refresh token has to be handed over to be revoked - dropping it
      // locally alone would leave a credential that still works for 30 days.
      await fetch(`${API}/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ refreshToken }),
      }).catch(() => {});
    }
  };

  return {
    user,
    loading,
    login,
    register,
    setPassword,
    completeOnboarding,
    loginWithGoogle,
    logout,
  };
}
