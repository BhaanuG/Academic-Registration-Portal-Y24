/**
 * Live In-Memory Portal Store with Real-Time Cross-Tab BroadcastChannel Sync
 * Zero localStorage and zero sessionStorage.
 * All updates propagate across components and open tabs in a fraction of a second.
 */

const inMemoryStore = new Map();
const listeners = new Set();

const channel =
  typeof window !== "undefined" && typeof window.BroadcastChannel !== "undefined"
    ? new window.BroadcastChannel("klef-portal-live-sync")
    : null;

if (channel) {
  channel.onmessage = (event) => {
    const { type, key, value } = event.data || {};
    if (!key) return;
    if (type === "SET") {
      inMemoryStore.set(key, value);
      listeners.forEach((fn) => {
        try {
          fn(key, value);
        } catch {}
      });
    } else if (type === "DELETE") {
      inMemoryStore.delete(key);
      listeners.forEach((fn) => {
        try {
          fn(key, undefined);
        } catch {}
      });
    } else if (type === "CLEAR") {
      inMemoryStore.clear();
      listeners.forEach((fn) => {
        try {
          fn(null, undefined);
        } catch {}
      });
    }
  };
}

export function readLocalRecord(key, fallback) {
  if (inMemoryStore.has(key)) {
    const val = inMemoryStore.get(key);
    try {
      return JSON.parse(JSON.stringify(val));
    } catch {
      return val;
    }
  }
  return fallback;
}

export function writeLocalRecord(key, value, skipServerSync = false) {
  let cloned = value;
  try {
    cloned = JSON.parse(JSON.stringify(value));
  } catch {}
  inMemoryStore.set(key, cloned);
  if (!skipServerSync && typeof window !== "undefined") {
    fetch("/portal-api/auth", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value: cloned }),
    }).catch(() => {});
  }
  inMemoryStore.set(key, cloned);

  if (channel) {
    try {
      channel.postMessage({ type: "SET", key, value: cloned });
    } catch {}
  }

  listeners.forEach((fn) => {
    try {
      fn(key, cloned);
    } catch {}
  });
}

export function deleteLocalRecord(key) {
  inMemoryStore.delete(key);

  if (channel) {
    try {
      channel.postMessage({ type: "DELETE", key });
    } catch {}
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

if (typeof window !== "undefined") {
  const syncFromServer = () => {
    fetch("/portal-api/auth?syncStore=1")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.entries && typeof data.entries === "object") {
          Object.entries(data.entries).forEach(([k, v]) => {
            const prev = inMemoryStore.get(k);
            if (JSON.stringify(prev) !== JSON.stringify(v)) {
              inMemoryStore.set(k, v);
              listeners.forEach((fn) => {
                try {
                  fn(k, v);
                } catch {}
              });
            }
          });
        }
      })
      .catch(() => {});
  };
  syncFromServer();
  setInterval(() => {
    if (document.visibilityState === "visible") syncFromServer();
  }, 15000);
  window.addEventListener("focus", syncFromServer);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") syncFromServer();
  });
}

export function clearInMemoryStore() {
  inMemoryStore.clear();
  if (channel) {
    try {
      channel.postMessage({ type: "CLEAR", key: "*" });
    } catch {}
  }
}
