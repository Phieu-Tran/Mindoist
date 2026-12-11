export type Theme = 'light' | 'dark' | 'system';
export function getStoredTheme(): Theme {
  const stored = localStorage.getItem('theme');
  if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  return 'system';
}

export function resolveTheme(theme: Theme): 'light' | 'dark' {
  if (theme !== 'system') return theme;
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

const THEME_COLOR: Record<'light' | 'dark', string> = {
  light: '#f5f5f5',
  dark: '#09090b',
};

export const THEME_CHANGE_EVENT = 'mindoist:theme-change';

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  const resolved = resolveTheme(theme);
  root.classList.remove('light', 'dark');
  root.classList.add(resolved);
  // HeroUI's variants also key off data-theme; keep both in step.
  root.dataset.theme = resolved;
  // Keep the browser chrome (address bar, task switcher) in sync with a
  // manually-picked theme too, not just the OS-preference media query the
  // static <meta> tags in index.html cover for the pre-hydration paint.
  document.querySelectorAll('meta[name="theme-color"]').forEach(meta => {
    meta.setAttribute('content', THEME_COLOR[resolved]);
  });
  // ThemeToggle renders in both the sidebar and Settings at once; each keeps
  // its own local state, so without this event the one that didn't trigger
  // the change keeps showing the old theme until it happens to remount.
  window.dispatchEvent(new CustomEvent<Theme>(THEME_CHANGE_EVENT, { detail: theme }));
}

export function initializeAppearance() {
  applyTheme(getStoredTheme());
}
