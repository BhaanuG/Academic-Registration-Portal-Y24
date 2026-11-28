// Student data is stored in Turso SQL and hydrated after authentication.
const cachedStudentsMap = new Map();

export function hydrateStudents(list) {
  if (!Array.isArray(list)) return;
  cachedStudentsMap.clear();
  for (const s of list) {
    if (s?.username) cachedStudentsMap.set(s.username, { ...s });
  }
}

export function findStudentById(studentId) {
  if (!studentId) return null;
  return cachedStudentsMap.get(String(studentId).trim()) || null;
}

export function getAllStudents() {
  return Array.from(cachedStudentsMap.values());
}

export function updateStudentPasswordInSql(studentId, newPasswordHash) {
  if (!studentId || !newPasswordHash) return false;
  const student = cachedStudentsMap.get(studentId);
  if (student) {
    student.passwordHash = newPasswordHash;
    return true;
  }
  return false;
}

export function updateStudentRecord(studentId, fields) {
  if (!studentId || !fields) return false;
  const student = cachedStudentsMap.get(studentId);
  if (student) {
    Object.assign(student, fields);
    return true;
  }
  return false;
}

export function deleteStudentRecord(studentId) {
  if (!studentId) return false;
  return cachedStudentsMap.delete(studentId);
}
