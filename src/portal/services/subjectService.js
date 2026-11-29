export { buckets, initialSelections } from "./academicData";
import {
  getStudentSubjectSelectionsSql,
  saveStudentSubjectSelectionsSql,
} from "./studentProgressSqlService";

export function getSelectionStorageKey(studentId) {
  return `klef-subject-selections-${studentId}`;
}

export function loadStudentSelections(studentId) {
  return getStudentSubjectSelectionsSql(studentId);
}

export function saveStudentSelections(studentId, selections) {
  saveStudentSubjectSelectionsSql(studentId, selections);
}
