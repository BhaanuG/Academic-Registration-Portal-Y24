export function isValidStudentId(studentId) {
  return /^\d{10}$/.test(studentId);
}

export function passwordsMatch(password, confirmation) {
  return password === confirmation;
}

/** [label, test] for each thing a new password needs. Checked while typing and again on the server. */
export const passwordRules = [
  ["At least 8 characters", (p) => p.length >= 8],
  ["One capital letter (A-Z)", (p) => /[A-Z]/.test(p)],
  ["One small letter (a-z)", (p) => /[a-z]/.test(p)],
  ["One number (0-9)", (p) => /[0-9]/.test(p)],
  ["One symbol (such as @ # $ !)", (p) => /[^A-Za-z0-9\s]/.test(p)],
];

/** What is missing from a new password, or "" if it is strong enough. */
export function weakPassword(password) {
  const missing = passwordRules.filter(([, test]) => !test(password)).map(([label]) => label.toLowerCase());
  return missing.length ? `The new password is too weak. It still needs: ${missing.join(", ")}.` : "";
}
