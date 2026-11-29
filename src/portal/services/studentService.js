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

export function saveLastRoute(pathname) {
  writeLocalRecord("klef-last-route", pathname);
}

export function getLastRoute() {
  return readLocalRecord("klef-last-route", null);
}
