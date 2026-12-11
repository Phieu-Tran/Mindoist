export type Density = 'compact' | 'cozy' | 'comfortable';

export function storedDensity(): Density {
  const stored = localStorage.getItem('mindoist:density');
  return stored === 'compact' || stored === 'comfortable' ? stored : 'cozy';
}

/** Task-row density (Settings → Appearance): stored per device, applied as data-density on <html>. */
export function applyDensity(density: Density) {
  localStorage.setItem('mindoist:density', density);
  document.documentElement.dataset.density = density;
  window.dispatchEvent(new CustomEvent('mindoist:density-change', { detail: { density } }));
}
