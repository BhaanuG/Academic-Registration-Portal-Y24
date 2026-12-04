// The signed-in student's registration: kept in memory, autosaved to the server.
import { request } from "./request";

const SAVE_DELAY = 500;
const RETRY_DELAY = 5000;

let current = null; // { studentId, selections, preferences, lastRoute }
let savedJson = "";
let savedSeq = 0;
// Lets the server tell this page's own saves from those of another tab or device.
let base = null; // the version this page loaded
let writer = "";
let seq = 0;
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
  const { version, ...data } = registration || {};
  current = studentId ? { studentId, ...data } : null;
  savedJson = JSON.stringify(current);
  base = version;
  // Not crypto.randomUUID: that is missing on plain-http network addresses.
  writer = Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(36)).join("-");
  seq = savedSeq = 0;
  setError("");
}

export const getRegistration = (studentId) =>
  current?.studentId === studentId ? current : { selections: {}, preferences: {}, lastRoute: null };

/** True if the server had to drop a choice, e.g. a course withdrawn while this page was open. */
function wasTrimmed(sent, stored) {
  const missing = (a, b) =>
    Object.entries(a).some(([key, value]) =>
      Array.isArray(value) ? value.some((v, i) => v && v !== b[key]?.[i]) : value && value !== b[key],
    );
  return missing(sent.selections, stored.selections) || missing(sent.preferences, stored.preferences);
}

async function send() {
  const sent = current;
  const json = JSON.stringify(sent);
  const mySeq = ++seq;
  const myWriter = writer;
  try {
    const { registration } = await request("registration", {
      method: "PUT",
      body: { ...sent, writer, seq: mySeq, base },
      keepalive: true, // finishes even if the page is closed
    });
    if (myWriter !== writer || mySeq < savedSeq) return;
    savedSeq = mySeq;
    savedJson = json;
    setError(
      wasTrimmed(sent, registration)
        ? "Some of your choices are no longer available and were not saved. Reload the page to see your current registration."
        : "",
    );
  } catch (err) {
    if (myWriter !== writer) return;
    // Nothing chosen on this page yet, so there is nothing to lose: show the newer version.
    // Happens when a page is refreshed before its last save has reached the server.
    if (err.status === 409 && !hasNewChoices()) {
      current = null;
      window.location.reload();
      return;
    }
    setError(`Your latest changes are not saved. ${err.message}`);
    // Signed out, rejected or changed elsewhere: retrying cannot help.
    if (err.status < 400 || err.status === 429 || err.status >= 500) timer = setTimeout(flushRegistration, RETRY_DELAY);
  }
}

function hasNewChoices() {
  const choices = (r) => JSON.stringify([r?.selections, r?.preferences]);
  return choices(current) !== choices(JSON.parse(savedJson));
}

const isSaved = () => JSON.stringify(current) === savedJson;

/** Saves what is pending, one request at a time. Resolves to whether everything is saved. */
export async function flushRegistration() {
  clearTimeout(timer);
  while (inFlight) await inFlight;
  if (!current || isSaved()) return true;
  inFlight = send();
  await inFlight;
  inFlight = null;
  return isSaved();
}

export function updateRegistration(studentId, changes) {
  if (current?.studentId !== studentId) return;
  current = { ...current, ...changes };
  clearTimeout(timer);
  timer = setTimeout(flushRegistration, SAVE_DELAY);
}

if (typeof window !== "undefined") {
  // No time to wait for a save in flight; the sequence number makes the newest one win.
  window.addEventListener("pagehide", () => {
    if (current && !isSaved()) send();
  });
}
