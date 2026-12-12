import { createUpdateReloader, scheduleUpdateChecks, watchForNewWorker } from './pwa-update';

/** Registers the service worker and keeps open tabs on the latest deploy. */
export function installPwaUpdates(onNavigated: (listener: () => void) => void) {
  if (!import.meta.env.PROD || !__MINDOIST_PWA__ || !('serviceWorker' in navigator)) return;
  const reloader = createUpdateReloader();
  onNavigated(() => reloader.navigated());
  watchForNewWorker(navigator.serviceWorker, () => reloader.updateReady());

  const register = () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then(registration => {
        scheduleUpdateChecks(registration);
      })
      .catch(() => {
        // No service worker (private mode, blocked): the app still works online.
      });
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}
