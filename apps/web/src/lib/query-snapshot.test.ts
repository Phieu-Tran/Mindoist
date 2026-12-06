import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import {
  clearQuerySnapshots,
  isAwaitingServer,
  isSnapshotKey,
  persistQuerySnapshot,
  restoreQuerySnapshot,
  type SnapshotStore,
} from './query-snapshot';

function memoryStore() {
  const records = new Map<string, Awaited<ReturnType<SnapshotStore['get']>>>();
  const store: SnapshotStore = {
    get: async userId => records.get(userId),
    set: async (userId, snapshot) => { records.set(userId, structuredClone(snapshot)); },
    clear: async () => { records.clear(); },
  };
  return { store, records };
}

const todayKey = ['tasks', { query: 'filter=today' }] as const;

afterEach(() => { vi.useRealTimers(); });

describe('query snapshot', () => {
  it('keeps the first-screen lists and nothing fetched per item', () => {
    expect(isSnapshotKey(todayKey)).toBe(true);
    expect(isSnapshotKey(['projects'])).toBe(true);
    expect(isSnapshotKey(['task-counts'])).toBe(true);
    expect(isSnapshotKey(['tasks', 'detail', 't1'])).toBe(false);
    expect(isSnapshotKey(['projects', 'p1'])).toBe(false);
    expect(isSnapshotKey(['calendar', 'projection', {}])).toBe(false);
  });

  it('saves lists shortly after they change and restores them as stale data', async () => {
    vi.useFakeTimers();
    const { store, records } = memoryStore();
    const first = new QueryClient();
    const stop = persistQuerySnapshot(first, 'u1', store);
    first.setQueryData(todayKey, [{ id: 't1', title: 'Saved task' }]);
    first.setQueryData(['projects'], [{ id: 'p1' }]);
    first.setQueryData(['tasks', 'detail', 't1'], { id: 't1' });
    expect(records.size).toBe(0);
    await vi.advanceTimersByTimeAsync(2_000);
    stop();
    expect(records.get('u1')?.entries.map(entry => entry.key)).toEqual([['projects'], todayKey]);

    const second = new QueryClient();
    expect(await restoreQuerySnapshot(second, 'u1', store)).toBe(2);
    expect(second.getQueryData(todayKey)).toEqual([{ id: 't1', title: 'Saved task' }]);
    // Restored data never counts as fresh: the list still refetches on mount.
    expect(second.getQueryState(todayKey)?.dataUpdatedAt).toBe(1);
    expect(second.getQueryData(['tasks', 'detail', 't1'])).toBeUndefined();
  });

  it('does not replace data that is already loaded, or read another user', async () => {
    const { store } = memoryStore();
    await store.set('u1', { savedAt: 1, entries: [{ key: todayKey, data: [{ id: 'old' }] }] });
    const client = new QueryClient();
    client.setQueryData(todayKey, [{ id: 'live' }]);
    expect(await restoreQuerySnapshot(client, 'u1', store)).toBe(0);
    expect(client.getQueryData(todayKey)).toEqual([{ id: 'live' }]);
    expect(await restoreQuerySnapshot(new QueryClient(), 'u2', store)).toBe(0);
  });

  it('writes nothing after it is stopped, and a refetch with the same data is not written again', async () => {
    vi.useFakeTimers();
    const { store } = memoryStore();
    const set = vi.spyOn(store, 'set');
    const client = new QueryClient();
    const stop = persistQuerySnapshot(client, 'u1', store);
    const data = [{ id: 't1' }];
    client.setQueryData(todayKey, data);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(set).toHaveBeenCalledTimes(1);
    client.setQueryData(todayKey, data);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(set).toHaveBeenCalledTimes(1);
    client.setQueryData(todayKey, [{ id: 't2' }]);
    stop();
    await vi.advanceTimersByTimeAsync(2_000);
    expect(set).toHaveBeenCalledTimes(1);
  });

  it('leaves nothing behind when it is stopped while a write is in flight', async () => {
    vi.useFakeTimers();
    const { store, records } = memoryStore();
    let release!: () => void;
    const slowStore: SnapshotStore = {
      ...store,
      set: async (userId, snapshot) => { await new Promise<void>(resolve => { release = resolve; }); await store.set(userId, snapshot); },
    };
    const client = new QueryClient();
    const stop = persistQuerySnapshot(client, 'u1', slowStore);
    client.setQueryData(todayKey, [{ id: 't1' }]);
    await vi.advanceTimersByTimeAsync(2_000);
    // Sign-out: the record is cleared and saving stops, then the write lands.
    await clearQuerySnapshots(slowStore);
    stop();
    release();
    await vi.advanceTimersByTimeAsync(10);
    expect(records.size).toBe(0);
  });

  it('reports a restored list as waiting for the server until it answers, fails or is offline', async () => {
    const { store } = memoryStore();
    await store.set('u1', { savedAt: 1, entries: [{ key: todayKey, data: [{ id: 'old' }] }] });
    const client = new QueryClient();
    await restoreQuerySnapshot(client, 'u1', store);
    const restored = client.getQueryState(todayKey)!;
    const base = { data: restored.data, dataUpdatedAt: restored.dataUpdatedAt, isError: false, fetchStatus: 'fetching' };
    expect(isAwaitingServer(base)).toBe(true);
    // Also before the request has started (first render).
    expect(isAwaitingServer({ ...base, fetchStatus: 'idle' })).toBe(true);
    expect(isAwaitingServer({ ...base, isError: true })).toBe(false);
    expect(isAwaitingServer({ ...base, fetchStatus: 'paused' })).toBe(false);
    client.setQueryData(todayKey, [{ id: 'fresh' }]);
    const answered = client.getQueryState(todayKey)!;
    expect(isAwaitingServer({ ...base, data: answered.data, dataUpdatedAt: answered.dataUpdatedAt })).toBe(false);
    expect(isAwaitingServer({ ...base, data: undefined, dataUpdatedAt: 0 })).toBe(false);
  });

  it('clears every saved list and survives a failing store', async () => {
    const { store, records } = memoryStore();
    await store.set('u1', { savedAt: 1, entries: [] });
    await clearQuerySnapshots(store);
    expect(records.size).toBe(0);
    const broken: SnapshotStore = {
      get: async () => { throw new Error('blocked'); },
      set: async () => { throw new Error('blocked'); },
      clear: async () => { throw new Error('blocked'); },
    };
    expect(await restoreQuerySnapshot(new QueryClient(), 'u1', broken)).toBe(0);
    await expect(clearQuerySnapshots(broken)).resolves.toBeUndefined();
  });
});
