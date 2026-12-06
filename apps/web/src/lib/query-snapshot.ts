import type { Query, QueryClient, QueryKey } from '@tanstack/react-query';

/**
 * Last-known lists, kept on this device so a page load can draw them at once.
 *
 * Every load used to start from an empty cache and wait for the API, which is
 * the slow part (a cold API takes seconds). Now the lists that were on screen
 * last time are put back before the workspace mounts and the same requests
 * still go out; their answers replace what was restored. Restored data is
 * always treated as stale, so nothing here stops a refetch.
 *
 * One record per user, in IndexedDB (a task list is hundreds of kilobytes -
 * too much for localStorage). Removed on sign-out.
 */

const DB_NAME = 'mindoist-query-snapshot';
const STORE = 'snapshots';
const SAVE_DELAY_MS = 1_500;
const MAX_TASK_LISTS = 8;
// Old enough that every query is stale and refetches on mount. It also marks
// the data as restored: nothing the server sends carries this timestamp.
const RESTORED_UPDATED_AT = 1;

/**
 * True while a query shows a list restored from the last visit and the server
 * has not answered yet. Fine to draw; not fine to decide from - "this task is
 * not in the list" may only mean it was created since. A failed or paused
 * (offline) request ends the wait: the restored list is then all there is.
 */
export function isAwaitingServer(query: { data: unknown; dataUpdatedAt: number; isError: boolean; fetchStatus: string }) {
  return query.data !== undefined
    && query.dataUpdatedAt === RESTORED_UPDATED_AT
    && !query.isError
    && query.fetchStatus !== 'paused';
}

interface SnapshotEntry {
  key: QueryKey;
  data: unknown;
}

interface Snapshot {
  savedAt: number;
  entries: SnapshotEntry[];
}

/** Storage seam: IndexedDB in the browser, an in-memory map in tests. */
export interface SnapshotStore {
  get(userId: string): Promise<Snapshot | undefined>;
  set(userId: string, snapshot: Snapshot): Promise<void>;
  clear(): Promise<void>;
}

export function canUseQuerySnapshot() {
  return typeof indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('query snapshot database is blocked'));
  });
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = run(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export const indexedDbSnapshotStore: SnapshotStore = {
  get: userId => withStore<Snapshot | undefined>('readonly', store => store.get(userId)),
  set: async (userId, snapshot) => { await withStore('readwrite', store => store.put(snapshot, userId)); },
  clear: async () => { await withStore('readwrite', store => store.clear()); },
};

function isTaskList(key: QueryKey) {
  return key.length === 2 && key[0] === 'tasks' && typeof key[1] === 'object' && key[1] !== null;
}

const SINGLE_KEYS = new Set(['task-counts', 'projects', 'tags', 'countdowns', 'settings', 'areas']);

/** The lists the first screen is drawn from. Details, calendar ranges and
 * anything fetched per item are left out: they are cheap to refetch and would
 * only grow the record. */
export function isSnapshotKey(key: QueryKey) {
  if (isTaskList(key)) return true;
  return key.length === 1 && typeof key[0] === 'string' && SINGLE_KEYS.has(key[0]);
}

function snapshotQueries(client: QueryClient): Query[] {
  const queries = client.getQueryCache().getAll()
    .filter(query => query.state.status === 'success' && query.state.data !== undefined && isSnapshotKey(query.queryKey));
  const taskLists = queries.filter(query => isTaskList(query.queryKey))
    .sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)
    .slice(0, MAX_TASK_LISTS);
  return [...queries.filter(query => !isTaskList(query.queryKey)), ...taskLists];
}

/**
 * Puts the saved lists back into `client`. Queries that already hold data are
 * left alone. Returns how many were restored; never throws.
 */
export async function restoreQuerySnapshot(
  client: QueryClient,
  userId: string,
  store: SnapshotStore = indexedDbSnapshotStore,
): Promise<number> {
  try {
    const snapshot = await store.get(userId);
    if (!snapshot || !Array.isArray(snapshot.entries)) return 0;
    let restored = 0;
    for (const entry of snapshot.entries) {
      if (!Array.isArray(entry?.key) || !isSnapshotKey(entry.key) || entry.data === undefined) continue;
      if (client.getQueryData(entry.key) !== undefined) continue;
      client.setQueryData(entry.key, entry.data, { updatedAt: RESTORED_UPDATED_AT });
      restored += 1;
    }
    return restored;
  } catch {
    return 0;
  }
}

/**
 * Saves the lists whenever they change, shortly after the change, and when
 * the tab is hidden. Returns a function that stops it.
 */
export function persistQuerySnapshot(
  client: QueryClient,
  userId: string,
  store: SnapshotStore = indexedDbSnapshotStore,
): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // What was last written, by query: unchanged data keeps its identity across
  // refetches, so comparing references is enough to skip an identical write.
  let saved = new Map<string, unknown>();

  const save = async () => {
    timer = undefined;
    if (stopped) return;
    // A list holding an unconfirmed (optimistic) row is not worth keeping;
    // the mutation settling triggers another save.
    if (client.isMutating() > 0) {
      schedule();
      return;
    }
    const queries = snapshotQueries(client);
    const next = new Map(queries.map(query => [query.queryHash, query.state.data]));
    const unchanged = next.size === saved.size && [...next].every(([hash, data]) => saved.get(hash) === data);
    if (unchanged) return;
    try {
      await store.set(userId, {
        savedAt: Date.now(),
        entries: queries.map(query => ({ key: query.queryKey, data: query.state.data })),
      });
      saved = next;
      // Stopped while the write was in flight - on sign-out the record was
      // cleared a moment ago and this write may have landed after it. Leave
      // nothing behind.
      if (stopped) await store.clear();
    } catch {
      // Storage unavailable or full: the next load just starts empty.
    }
  };

  function schedule() {
    if (stopped || timer !== undefined) return;
    timer = setTimeout(() => { void save(); }, SAVE_DELAY_MS);
  }

  const unsubscribe = client.getQueryCache().subscribe(event => {
    if (event.type === 'updated' && event.action.type === 'success' && isSnapshotKey(event.query.queryKey)) schedule();
  });

  const onHidden = () => {
    if (typeof document === 'undefined' || document.visibilityState !== 'hidden' || timer === undefined) return;
    clearTimeout(timer);
    void save();
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onHidden);

  return () => {
    stopped = true;
    if (timer !== undefined) clearTimeout(timer);
    unsubscribe();
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onHidden);
  };
}

/** Removes every saved list on this device (sign-out, or a session that ended). */
export async function clearQuerySnapshots(store: SnapshotStore = indexedDbSnapshotStore) {
  if (store === indexedDbSnapshotStore && !canUseQuerySnapshot()) return;
  try {
    await store.clear();
  } catch {
    // Nothing stored, or storage unavailable.
  }
}
