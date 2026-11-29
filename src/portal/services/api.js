/**
 * Persistent Client-Side Portal Store
 * Synchronizes with browser storage so that active student sessions,
 * preferences, cluster choices, and admin updates persist seamlessly across page refreshes.
 */

const inMemoryStore = new Map();
const listeners = new Set();

function isBrowser() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function readLocalRecord(key, fallback) {
  // 1. Check in-memory store
  if (inMemoryStore.has(key)) {
    const val = inMemoryStore.get(key);
    try {
      return JSON.parse(JSON.stringify(val));
    } catch {
      return val;
    }
  }

  // 2. Fall back to persistent browser storage across page refreshes
  if (isBrowser()) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        inMemoryStore.set(key, parsed);
        return parsed;
      }
    } catch (e) {
      // In case localStorage throws security error or corrupt JSON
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

  // Persist to localStorage across page refreshes
  if (isBrowser()) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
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

  if (isBrowser()) {
    try {
      window.localStorage.removeItem(key);
    } catch (e) {}
  }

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
  if (isBrowser()) {
    try {
      window.localStorage.clear();
    } catch (e) {}
  }
}
