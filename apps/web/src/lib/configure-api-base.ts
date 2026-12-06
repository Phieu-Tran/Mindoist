import { API_ROUTES } from './api-routes';

// The app has dozens of call sites doing fetch('/tasks'), fetch('/projects'),
// etc. directly against relative paths - written under the assumption that
// the web app and API always sit behind the same origin (a reverse proxy
// routes API path prefixes to the api container, everything else to this
// one; see README "Deploy"). That assumption breaks once the API moves to
// its own subdomain (e.g. api-mindoist.example.com). Rather than prefixing
// every one of those call sites individually - error-prone, and several
// already were missed before this - this patches the single shared entry
// point they all go through: window.fetch.
//
// A no-op when VITE_API_URL is unset (the default, single-origin setup).
// Requests that already resolve to an absolute URL (some call sites already
// build one manually) are left untouched, so this can't double-prefix them.
//
// VITE_API_REGION (optional) pins the Supabase Edge Function to one region.
// By default the function runs in the region nearest the *visitor*, which is
// not where the database lives: every SQL query then crosses regions (measured
// ~235 ms per query, and the function's single DB connection serializes them,
// so the ~10 requests of an app start queue up for seconds). Running the
// function next to the database turns that into one browser round trip per
// request and ~5 ms per query. It is sent as the `forceFunctionRegion` query
// parameter rather than the `x-region` header, which would need to be added
// to the API's CORS allow-list first.
export function configureApiBase() {
  const base = import.meta.env.VITE_API_URL;
  if (!base) return;
  const region = import.meta.env.VITE_API_REGION;

  const pinRegion = (url: string) => {
    if (!region || url.includes('forceFunctionRegion=')) return url;
    return `${url}${url.includes('?') ? '&' : '?'}forceFunctionRegion=${encodeURIComponent(region)}`;
  };

  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === 'string') {
      if (API_ROUTES.some(route => input.startsWith(route))) {
        return originalFetch(pinRegion(`${base}${input}`), init);
      }
      // Call sites that already build an absolute API URL themselves.
      if (input.startsWith(`${base}/`)) return originalFetch(pinRegion(input), init);
    }
    return originalFetch(input, init);
  };
}
