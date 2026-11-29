import {
  getStudentProgressSql,
  saveStudentProgressSql,
  getStudentSessionSnapshotSql,
  saveStudentSessionSnapshotSql,
} from "./studentProgressSqlService";
import { findStudentById } from "./studentData";

export function getStudentCluster(studentId) {
  const student = findStudentById(studentId);
  if (student?.cluster) return student.cluster;
  const progress = getStudentProgressSql(studentId);
  return progress?.cluster || "Cluster 2";
}

export function saveStudentCluster(studentId, cluster) {
  const student = findStudentById(studentId);
  const fixedCluster = student?.cluster || cluster;
  saveStudentProgressSql(studentId, { cluster: fixedCluster });
}

export function saveLastRoute(pathname, studentId) {
  if (studentId) {
    saveStudentProgressSql(studentId, { last_route: pathname });
  }
}

export function getLastRoute(studentId) {
  if (studentId) {
    const progress = getStudentProgressSql(studentId);
    if (progress?.last_route) return progress.last_route;
  }
  return null;
}

/**
 * Save live session snapshot for a student (cluster, selections, preferences, lastRoute)
 * directly into the SQL session snapshots table (student_session_snapshots).
 */
export function saveStudentSessionSnapshot(studentId, sessionData) {
  if (!studentId) return;
  saveStudentSessionSnapshotSql(studentId, sessionData);
}

export function getStudentSessionSnapshot(studentId) {
  if (!studentId) return null;
  return getStudentSessionSnapshotSql(studentId);
}
