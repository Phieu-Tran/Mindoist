import { afterEach, describe, expect, it, vi } from 'vitest';
import { UPDATE_CHECK_INTERVAL_MS, createUpdateReloader, scheduleUpdateChecks, watchForNewWorker } from './pwa-update';

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  document.dispatchEvent(new Event('visibilitychange'));
}

afterEach(() => {
  setVisibility('visible');
  vi.useRealTimers();
});

describe('createUpdateReloader', () => {
  it('waits for the next navigation while the tab is visible', () => {
    setVisibility('visible');
    const reload = vi.fn();
    const reloader = createUpdateReloader({ reload });

    reloader.navigated();
    expect(reload).not.toHaveBeenCalled();

    reloader.updateReady();
    expect(reload).not.toHaveBeenCalled();
    expect(reloader.pending).toBe(true);

    reloader.navigated();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads when a tab with a pending update is hidden', () => {
    setVisibility('visible');
    const reload = vi.fn();
    const reloader = createUpdateReloader({ reload });

    reloader.updateReady();
    setVisibility('hidden');
    expect(reload).toHaveBeenCalledTimes(1);

    reloader.navigated();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads at once when the update lands in a hidden tab', () => {
    setVisibility('hidden');
    const reload = vi.fn();
    createUpdateReloader({ reload }).updateReady();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('never reloads without an update', () => {
    const reload = vi.fn();
    const reloader = createUpdateReloader({ reload });
    setVisibility('hidden');
    reloader.navigated();
    expect(reload).not.toHaveBeenCalled();
  });
});

describe('scheduleUpdateChecks', () => {
  it('checks on an interval and when the tab comes back into view', () => {
    vi.useFakeTimers();
    const update = vi.fn().mockResolvedValue(undefined);
    const stop = scheduleUpdateChecks({ update }, { isOnline: () => true });

    vi.advanceTimersByTime(UPDATE_CHECK_INTERVAL_MS);
    expect(update).toHaveBeenCalledTimes(1);

    setVisibility('hidden');
    expect(update).toHaveBeenCalledTimes(1);
    setVisibility('visible');
    expect(update).toHaveBeenCalledTimes(2);

    stop();
    vi.advanceTimersByTime(UPDATE_CHECK_INTERVAL_MS);
    setVisibility('visible');
    expect(update).toHaveBeenCalledTimes(2);
  });

  it('skips checks while offline', () => {
    vi.useFakeTimers();
    const update = vi.fn().mockResolvedValue(undefined);
    const stop = scheduleUpdateChecks({ update }, { isOnline: () => false });
    vi.advanceTimersByTime(UPDATE_CHECK_INTERVAL_MS);
    setVisibility('visible');
    expect(update).not.toHaveBeenCalled();
    stop();
  });
});

describe('watchForNewWorker', () => {
  function fakeContainer(controller: unknown, active: boolean) {
    const target = new EventTarget();
    return {
      controller: controller as ServiceWorker | null,
      addEventListener: target.addEventListener.bind(target) as ServiceWorkerContainer['addEventListener'],
      getRegistration: () => Promise.resolve(active ? ({ active: {} } as ServiceWorkerRegistration) : undefined),
      fire: () => target.dispatchEvent(new Event('controllerchange')),
    };
  }

  it('reports a new worker taking over a controlled tab', async () => {
    const container = fakeContainer({}, true);
    const onUpdate = vi.fn();
    watchForNewWorker(container, onUpdate);
    await Promise.resolve();
    container.fire();
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it('ignores the very first install, then reports later updates', async () => {
    const container = fakeContainer(null, false);
    const onUpdate = vi.fn();
    watchForNewWorker(container, onUpdate);
    await Promise.resolve();
    container.fire();
    expect(onUpdate).not.toHaveBeenCalled();
    container.fire();
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it('treats a hard-reloaded tab with an active worker as already installed', async () => {
    const container = fakeContainer(null, true);
    const onUpdate = vi.fn();
    watchForNewWorker(container, onUpdate);
    await Promise.resolve();
    await Promise.resolve();
    container.fire();
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });
});
