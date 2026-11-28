/**
 * Live In-Memory Portal Database Store
 * Completely eliminates browser localStorage and sessionStorage.
 * All course selections, preferences, clusters, credentials, and records
 * are held in dynamic memory and update in real-time.
 */

const inMemoryStore = new Map();
const listeners = new Set();

export function readLocalRecord(key, fallback) {
  if (inMemoryStore.has(key)) {
    const val = inMemoryStore.get(key);
    // Return deep clone to prevent mutation leak
    try {
      return JSON.parse(JSON.stringify(val));
    } catch {
      return val;
    }
  }
  return fallback;
}

export function writeLocalRecord(key, value) {
  try {
    const cloned = JSON.parse(JSON.stringify(value));
    inMemoryStore.set(key, cloned);
  } catch {
    inMemoryStore.set(key, value);
  }
  // Notify any active state listeners immediately
  listeners.forEach((fn) => {
    try {
      fn(key, value);
    } catch {}
  });
}

export function deleteLocalRecord(key) {
  inMemoryStore.delete(key);
  listeners.forEach((fn) => {
    try {
      fn(key, undefined);
    } catch {}
  });
}

export function subscribeToStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function clearInMemoryStore() {
  inMemoryStore.clear();
}
