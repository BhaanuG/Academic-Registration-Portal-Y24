import {
  getStudentFacultyPreferencesSql,
  saveStudentFacultyPreferencesSql,
} from "./studentProgressSqlService";

export function getPreferenceStorageKey(studentId) {
  return `klef-faculty-preferences-${studentId}`;
}

export function loadPreferences(studentId) {
  return getStudentFacultyPreferencesSql(studentId);
}

export function savePreferences(studentId, preferences) {
  saveStudentFacultyPreferencesSql(studentId, preferences);
}
