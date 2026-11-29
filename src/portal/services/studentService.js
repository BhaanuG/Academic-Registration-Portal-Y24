import { readLocalRecord, writeLocalRecord } from "./api";
import { findStudentById } from "./studentData";

export function getStudentCluster(studentId) {
  const student = findStudentById(studentId);
  if (student?.cluster) return student.cluster;
  return readLocalRecord(`klef-cluster-${studentId}`, "Cluster 2");
}

export function saveStudentCluster(studentId, cluster) {
  // If student has a fixed cluster in database, retain it
  const student = findStudentById(studentId);
  const fixedCluster = student?.cluster || cluster;
  writeLocalRecord(`klef-cluster-${studentId}`, fixedCluster);
}

export function saveLastRoute(pathname, studentId) {
  writeLocalRecord("klef-last-route", pathname);
  if (studentId) {
    writeLocalRecord(`klef-last-route-${studentId}`, pathname);
  }
}

export function getLastRoute(studentId) {
  if (studentId) {
    const studentRoute = readLocalRecord(`klef-last-route-${studentId}`, null);
    if (studentRoute) return studentRoute;
  }
  return readLocalRecord("klef-last-route", null);
}

/**
 * Save live session snapshot for a student (cluster, selections, preferences, lastRoute).
 * Executes real-time every second / on every change so returning students resume right where they left off.
 */
export function saveStudentSessionSnapshot(studentId, sessionData) {
  if (!studentId) return;
  const key = `klef-session-snapshot-${studentId}`;
  const existing = readLocalRecord(key, {});
  writeLocalRecord(key, {
    ...existing,
    ...sessionData,
    lastSaved: new Date().toISOString(),
  });
}

export function getStudentSessionSnapshot(studentId) {
  if (!studentId) return null;
  return readLocalRecord(`klef-session-snapshot-${studentId}`, null);
}
