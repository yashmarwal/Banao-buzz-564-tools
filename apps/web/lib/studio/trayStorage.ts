import { sanitizeStoredItem, type TrayItem } from './tray';

/**
 * Where the Tray keeps its items between visits: this browser's own IndexedDB (it can hold files, unlike
 * localStorage). Nothing leaves the device. Items are deleted by the Studio 24 hours after they were added.
 */
export interface TrayStorage {
  /** Every well-formed saved item. Damaged records are ignored. */
  loadAll(): Promise<TrayItem[]>;
  put(items: TrayItem[]): Promise<void>;
  remove(ids: string[]): Promise<void>;
}

const DB_NAME = 'banao_tray_v1';
const STORE = 'items';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open the Tray storage.'));
    request.onblocked = () => reject(new Error('The Tray storage is blocked by another tab.'));
  });
}

/** Run one write transaction; resolves only once the browser has really committed it (quota errors abort it). */
function write(db: IDBDatabase, work: (store: IDBObjectStore) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    work(tx.objectStore(STORE));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Could not save to the Tray storage.'));
    tx.onabort = () => reject(tx.error ?? new Error('The Tray storage is full or was blocked.'));
  });
}

/** IndexedDB storage, or null where the browser does not have it (or it is switched off). */
export function createTrayStorage(): TrayStorage | null {
  if (typeof indexedDB === 'undefined') return null;
  let dbPromise: Promise<IDBDatabase> | null = null;
  const db = () => (dbPromise ??= openDb().catch((err) => {
    dbPromise = null; // try again next time
    throw err;
  }));

  return {
    async loadAll() {
      const database = await db();
      const raw = await new Promise<unknown[]>((resolve, reject) => {
        const request = database.transaction(STORE, 'readonly').objectStore(STORE).getAll();
        request.onsuccess = () => resolve(request.result as unknown[]);
        request.onerror = () => reject(request.error ?? new Error('Could not read the Tray storage.'));
      });
      return raw.map(sanitizeStoredItem).filter((i): i is TrayItem => i !== null);
    },
    async put(items) {
      if (items.length === 0) return;
      const database = await db();
      await write(database, (store) => items.forEach((item) => store.put(item)));
    },
    async remove(ids) {
      if (ids.length === 0) return;
      const database = await db();
      await write(database, (store) => ids.forEach((id) => store.delete(id)));
    }
  };
}
