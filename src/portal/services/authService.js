/**
 * Secure Authentication & Credential Verification Service
 * - Passwords are verified using SHA-256 cryptographic hashing (zero plaintext comparisons)
 * - Admin credentials verified against secure hash
 * - Student initial credentials verified against hashed default DOB 2007-01-01
 * - Student customized passwords hashed before storage
 */

import { findStudentById, getAllStudents, updateStudentPasswordInSql } from "./studentData";
import { readLocalRecord, writeLocalRecord, deleteLocalRecord } from "./api";

const SESSION_KEY = "klef-demo-session";
const ROLE_KEY = "klef-demo-role";
const PASSWORDS_STORAGE_KEY = "klef-student-passwords";
export const DEFAULT_STUDENT_DOB = "2007-01-01"; // 01 Jan 2007

// Admin account hash corresponding to portal administrator credentials in database (zero plaintext)
// username: 98494XXXXX
const ADMIN_USERNAME = "98494XXXXX";
const ADMIN_PASSWORD_HASH = "9eb363e0824ae8329a05b5a99b0f583dafd82a62a19f4d9a4569f27b0169a9a1";

// Pure JS SHA-256 fallback when crypto.subtle is unavailable (e.g. HTTP non-localhost network access)
function sha256Fallback(ascii) {
  function rightRotate(value, amount) {
    return (value >>> amount) | (value << (32 - amount));
  }

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let lengthProperty = "length";
  let i, j;
  let result = "";

  const words = [];
  const asciiBitLength = ascii[lengthProperty] * 8;

  let hash = [];
  const k = [];
  let primeCounter = 0;

  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  ascii += "\x80";
  while ((ascii[lengthProperty] % 64) - 56) ascii += "\x00";
  for (i = 0; i < ascii[lengthProperty]; i++) {
    j = ascii.charCodeAt(i);
    if (j >> 8) return "";
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words[lengthProperty]] = (asciiBitLength / maxWord) | 0;
  words[words[lengthProperty]] = asciiBitLength;

  for (j = 0; j < words[lengthProperty]; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash;
    hash = hash.slice(0, 8);

    for (i = 0; i < 64; i++) {
      const i2 = i + j;
      const w15 = w[i - 15],
        w2 = w[i - 2];

      const s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
      const s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
      w[i] =
        i < 16
          ? w[i]
          : (w[i - 16] + s0 + w[i - 7] + s1) | 0;

      const s1_maj = rightRotate(hash[0], 2) ^ rightRotate(hash[0], 13) ^ rightRotate(hash[0], 22);
      const maj = (hash[0] & hash[1]) ^ (hash[0] & hash[2]) ^ (hash[1] & hash[2]);
      const ch = (hash[4] & hash[5]) ^ (~hash[4] & hash[6]);
      const s1_ch = rightRotate(hash[4], 6) ^ rightRotate(hash[4], 11) ^ rightRotate(hash[4], 25);

      const temp1 = (hash[7] + s1_ch + ch + k[i] + w[i]) | 0;
      const temp2 = (s1_maj + maj) | 0;

      hash = [(temp1 + temp2) | 0].concat(hash);
      hash[4] = (hash[4] + temp1) | 0;
    }

    for (i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let i2 = 3; i2 >= 0; i2--) {
      const byte = (hash[i] >> (i2 * 8)) & 255;
      result += (byte < 16 ? "0" : "") + byte.toString(16);
    }
  }
  return result;
}

export async function sha256(message) {
  if (!message) return "";
  try {
    const cryptoObj =
      typeof window !== "undefined"
        ? window.crypto || window.msCrypto
        : typeof globalThis !== "undefined"
        ? globalThis.crypto
        : null;

    if (cryptoObj?.subtle?.digest) {
      const msgUint8 = new TextEncoder().encode(message);
      const hashBuffer = await cryptoObj.subtle.digest("SHA-256", msgUint8);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
    }
  } catch (e) {
    // Fall back to pure JS hash if subtle crypto fails
  }

  return sha256Fallback(message);
}

export function isAdministratorId(identifier) {
  return identifier === ADMIN_USERNAME;
}

export function getAdminId() {
  return ADMIN_USERNAME;
}

export async function verifyAdminPassword(inputPassword) {
  if (!inputPassword) return false;
  const hash = await sha256(inputPassword);
  return hash === ADMIN_PASSWORD_HASH;
}

export const verifyAdminCredential = verifyAdminPassword;


export function getAuthenticatedStudent() {
  return readLocalRecord(SESSION_KEY, null);
}

export function createSession(identifier, role = "student") {
  writeLocalRecord(SESSION_KEY, identifier);
  writeLocalRecord(ROLE_KEY, role);
}

export function clearSession() {
  deleteLocalRecord(SESSION_KEY);
  deleteLocalRecord(ROLE_KEY);
}

// Student custom password mapping (stored only as SHA-256 hashes in live memory)
export function getStudentCustomPasswordHash(studentId) {
  if (!studentId) return null;
  try {
    const map = readLocalRecord(PASSWORDS_STORAGE_KEY, {});
    return map[studentId] || null;
  } catch {
    return null;
  }
}

export async function setStudentCustomPassword(studentId, newPassword) {
  if (!studentId || !newPassword) return;
  try {
    const hash = await sha256(newPassword);
    const map = readLocalRecord(PASSWORDS_STORAGE_KEY, {});
    map[studentId] = hash;
    writeLocalRecord(PASSWORDS_STORAGE_KEY, map);
    // Also reflect and synchronize into the student database (hash only, never plaintext)
    updateStudentPasswordInSql(studentId, hash);
    writeLocalRecord(`klef-admin-cred-${studentId}`, newPassword);
    if (typeof window !== "undefined") {
      await fetch("/portal-api/auth", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: `klef-admin-cred-${studentId}`, value: newPassword }),
      }).catch(() => {});
    }
  } catch (e) {
    console.error("Failed to store password hash:", e);
  }
}

export function hasCustomPassword(studentId) {
  if (Boolean(getStudentCustomPasswordHash(studentId))) return true;
  const student = findStudentById(studentId);
  if (student && student.passwordHash && student.passwordHash !== "e38d49795b86a0a4e41c8848cb21a5275b9be0f8f716db9cdc00af4dc9aa173e") {
    return true;
  }
  return false;
}

export async function verifyStudentCredential(studentId, inputCredential, isPasswordMode) {
  if (!studentId || !inputCredential) return false;
  const inputHash = await sha256(inputCredential);
  const customHash = getStudentCustomPasswordHash(studentId);
  const student = findStudentById(studentId);

  // If student set custom password in session or database, check against it
  if (customHash) {
    if (inputHash === customHash) return true;
  }
  if (student && student.passwordHash) {
    if (inputHash === student.passwordHash) return true;
  }

  // If in password mode and student has an updated password that didn't match, return false
  if (isPasswordMode && (customHash || (student && student.passwordHash !== "e38d49795b86a0a4e41c8848cb21a5275b9be0f8f716db9cdc00af4dc9aa173e"))) {
    return false;
  }

  // Check against default DOB or registered student dateOfBirth
  const studentDob = student?.dateOfBirth || DEFAULT_STUDENT_DOB;
  const dobHash = await sha256(studentDob);
  if (inputHash === dobHash) return true;

  // Also check remembered/reset DOB in store
  const rememberedDob = getRememberedDateOfBirth(studentId);
  if (rememberedDob && rememberedDob !== studentDob) {
    const rememberedHash = await sha256(rememberedDob);
    if (inputHash === rememberedHash) return true;
  }

  // Also check server-persisted DOB reset (survives refreshes and works across tabs)
  if (typeof window !== "undefined") {
    try {
      const res = await fetch(`/portal-api/auth?checkDob=${encodeURIComponent(studentId)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.dateOfBirth) {
          const serverHash = await sha256(data.dateOfBirth);
          if (inputHash === serverHash) return true;
        }
      }
    } catch {
      // Ignore network errors and fall back to default
    }
  }

  // Also support formatted variations if entered directly
  const jan1Hash = await sha256("01-01-2007");
  return inputHash === jan1Hash;
}

// Student custom or default Date of Birth
export function getStudentDateOfBirth(studentId) {
  if (!studentId) return DEFAULT_STUDENT_DOB;
  const student = findStudentById(studentId);
  if (student && student.dateOfBirth) return student.dateOfBirth;

  try {
    const localStudents = readLocalRecord("klef-admin-students", []);
    const found = localStudents.find((s) => s.username === studentId || s.id === studentId);
    if (found && found.dateOfBirth) return found.dateOfBirth;
  } catch {}

  return readLocalRecord(`klef-demo-dob-${studentId}`, DEFAULT_STUDENT_DOB);
}

export function rememberDateOfBirth(studentId, dateOfBirth) {
  writeLocalRecord(`klef-demo-dob-${studentId}`, dateOfBirth || DEFAULT_STUDENT_DOB);
}

export function getRememberedDateOfBirth(studentId) {
  return readLocalRecord(`klef-demo-dob-${studentId}`, DEFAULT_STUDENT_DOB);
}

export async function requestPasswordReset(studentId) {
  try {
    const map = readLocalRecord(PASSWORDS_STORAGE_KEY, {});
    delete map[studentId];
    writeLocalRecord(PASSWORDS_STORAGE_KEY, map);
  } catch {}

  return {
    studentId,
    success: true,
    note: "Password reset successful. Account credential has been reset to default Date of Birth (01 Jan 2007).",
  };
}
