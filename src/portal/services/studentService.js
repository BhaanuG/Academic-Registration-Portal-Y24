import { readLocalRecord, writeLocalRecord } from "./api";

export function getStudentCluster(studentId) {
  return readLocalRecord(`klef-cluster-${studentId}`, "");
}

export function saveStudentCluster(studentId, cluster) {
  writeLocalRecord(`klef-cluster-${studentId}`, cluster);
}

export function saveLastRoute(pathname) {
  writeLocalRecord("klef-last-route", pathname);
}

export function getLastRoute() {
  return readLocalRecord("klef-last-route", null);
}
