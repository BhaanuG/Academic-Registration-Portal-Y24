// The signed-in student's registration: kept in memory, autosaved to the server.
import { request } from "./request";

const SAVE_DELAY = 500;
const RETRY_DELAY = 5000;

let current = null; // { studentId, selections, preferences, lastRoute }
let savedJson = "";
let timer = null;
let inFlight = null;
let error = "";
const listeners = new Set();

function setError(message) {
  error = message;
  listeners.forEach((fn) => fn());
}

export const getSaveError = () => error;
export function subscribeToSaveError(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function hydrateRegistration(studentId, registration) {
  clearTimeout(timer);
  current = studentId ? { studentId, ...registration } : null;
  savedJson = JSON.stringify(current);
  setError("");
}

export const getRegistration = (studentId) =>
  current?.studentId === studentId ? current : { selections: {}, preferences: {}, lastRoute: null };

/** Saves one at a time, so an older save can never overwrite a newer one. */
export async function flushRegistration(options) {
  clearTimeout(timer);
  while (inFlight) await inFlight;
  const json = JSON.stringify(current);
  if (!current || json === savedJson) return;
  inFlight = request("registration", { method: "PUT", body: current, ...options })
    .then(() => {
      savedJson = json;
      setError("");
    })
    .catch((err) => {
      setError(`Your latest changes are not saved yet. ${err.message}`);
      // Signed out or rejected: retrying cannot help.
      if (err.status < 400 || err.status >= 500) timer = setTimeout(flushRegistration, RETRY_DELAY);
    })
    .finally(() => {
      inFlight = null;
    });
  await inFlight;
}

export function updateRegistration(studentId, changes) {
  if (current?.studentId !== studentId) return;
  current = { ...current, ...changes };
  clearTimeout(timer);
  timer = setTimeout(flushRegistration, SAVE_DELAY);
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => flushRegistration({ keepalive: true }));
}
