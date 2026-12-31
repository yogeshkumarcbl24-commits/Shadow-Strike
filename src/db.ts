// Small IndexedDB key-value store. Falls back to memory when storage is unavailable.
const mem = new Map<string, any>();
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('shadow-strike', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export async function load<T>(k: string, d: T): Promise<T> { try { const b = await open(); return await new Promise(ok => { const r = b.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result ?? d); r.onerror = () => ok(d); }); } catch { return mem.get(k) ?? d; } }
export async function save(k: string, v: any) { mem.set(k, v); try { const b = await open(); b.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch {} }
