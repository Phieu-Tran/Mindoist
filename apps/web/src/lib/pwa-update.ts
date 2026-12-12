/** How often an open tab asks the server for a newer service worker. The
 * browser only checks on its own at a page navigation, which a single-page
 * app left open for days never makes. */
export const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000;

interface UpdateReloaderDeps {
  doc?: Document;
  reload?: () => void;
}

/** Decides when a tab that runs an old build reloads into the new one.
 * Reloading under someone's hands would lose what they are typing, so a
 * visible tab waits for the next in-app navigation (the screen changes
 * anyway) or for the tab to be hidden; a hidden tab reloads at once. */
export function createUpdateReloader({ doc = document, reload = () => window.location.reload() }: UpdateReloaderDeps = {}) {
  let pending = false;
  let done = false;

  const reloadNow = () => {
    if (done) return;
    done = true;
    reload();
  };

  doc.addEventListener('visibilitychange', () => {
    if (pending && doc.visibilityState === 'hidden') reloadNow();
  });

  return {
    /** A new build has taken control of this tab. */
    updateReady() {
      pending = true;
      if (doc.visibilityState === 'hidden') reloadNow();
    },
    /** The app moved to another screen. */
    navigated() {
      if (pending) reloadNow();
    },
    get pending() {
      return pending;
    },
  };
}

/** Asks for a newer service worker now, every UPDATE_CHECK_INTERVAL_MS, and
 * whenever the tab comes back into view. */
export function scheduleUpdateChecks(
  registration: Pick<ServiceWorkerRegistration, 'update'>,
  { doc = document, isOnline = () => navigator.onLine }: { doc?: Document; isOnline?: () => boolean } = {},
) {
  const check = () => {
    if (!isOnline()) return;
    registration.update().catch(() => {
      // Offline or the server hiccuped: the next check tries again.
    });
  };
  const timer = setInterval(check, UPDATE_CHECK_INTERVAL_MS);
  const onVisible = () => {
    if (doc.visibilityState === 'visible') check();
  };
  doc.addEventListener('visibilitychange', onVisible);
  return () => {
    clearInterval(timer);
    doc.removeEventListener('visibilitychange', onVisible);
  };
}

type WorkerContainer = Pick<ServiceWorkerContainer, 'controller' | 'addEventListener' | 'getRegistration'>;

/** Calls onUpdate when a new service worker takes control of this tab
 * (workbox `skipWaiting` + `clientsClaim`). The first worker ever installed
 * also claims the tab, which is not an update, so it is skipped. */
export function watchForNewWorker(container: WorkerContainer, onUpdate: () => void) {
  let controlled = Boolean(container.controller);
  // A hard reload leaves the tab uncontrolled although a worker is active.
  void container.getRegistration().then(registration => {
    if (registration?.active) controlled = true;
  }).catch(() => undefined);
  container.addEventListener('controllerchange', () => {
    if (controlled) onUpdate();
    controlled = true;
  });
}
