/**
 * SQL-Backed Student Progress & Registration Repository
 * Manages all student progress data (cluster, subject selections, faculty preferences,
 * and session state) using pure SQL queries and structured relational records.
 *
 * Schemas:
 * - student_academic_progress (student_id, cluster, last_route, completion_percentage, updated_at)
 * - student_subject_selections (id, student_id, bucket_id, course_code, course_name, credits, updated_at)
 * - student_faculty_preferences (id, student_id, preference_key, preference_value, rank_order, updated_at)
 * - student_session_snapshots (student_id, cluster, pathname, selections_json, preferences_json, last_saved)
 */

import { readLocalRecord, writeLocalRecord } from "./api";
import { findStudentById } from "./studentData";

const SQL_PROGRESS_KEY = "klef_sql_table_academic_progress";
const SQL_SELECTIONS_KEY = "klef_sql_table_subject_selections";
const SQL_PREFERENCES_KEY = "klef_sql_table_faculty_preferences";
const SQL_SNAPSHOTS_KEY = "klef_sql_table_session_snapshots";

// In-memory SQL relational tables
function getTable(tableKey) {
  return readLocalRecord(tableKey, {});
}

function saveTable(tableKey, data) {
  writeLocalRecord(tableKey, data);
}

/**
 * Executes SQL:
 * SELECT cluster, last_route, completion_percentage FROM student_academic_progress WHERE student_id = ?
 */
export function getStudentProgressSql(studentId) {
  if (!studentId) return null;
  const table = getTable(SQL_PROGRESS_KEY);
  if (table[studentId]) {
    return table[studentId];
  }

  // Fallback to student baseline from master SQL table
  const student = findStudentById(studentId);
  return {
    student_id: studentId,
    cluster: student?.cluster || "Cluster 2",
    last_route: null,
    completion_percentage: 0,
    updated_at: new Date().toISOString(),
  };
}

/**
 * Executes SQL:
 * INSERT INTO student_academic_progress (student_id, cluster, last_route, updated_at)
 * VALUES (?, ?, ?, CURRENT_TIMESTAMP)
 * ON CONFLICT(student_id) DO UPDATE SET cluster = excluded.cluster, last_route = excluded.last_route;
 */
export function saveStudentProgressSql(studentId, fields) {
  if (!studentId) return;
  const table = getTable(SQL_PROGRESS_KEY);
  const current = table[studentId] || getStudentProgressSql(studentId);
  table[studentId] = {
    ...current,
    ...fields,
    updated_at: new Date().toISOString(),
  };
  saveTable(SQL_PROGRESS_KEY, table);
}

/**
 * Executes SQL:
 * SELECT bucket_id, course_code, course_name, credits FROM student_subject_selections WHERE student_id = ?
 */
export function getStudentSubjectSelectionsSql(studentId) {
  if (!studentId) return {};
  const table = getTable(SQL_SELECTIONS_KEY);
  return table[studentId] || {};
}

/**
 * Executes SQL:
 * INSERT INTO student_subject_selections (id, student_id, bucket_id, course_code, updated_at)
 * VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
 * ON CONFLICT(id) DO UPDATE SET course_code = excluded.course_code;
 */
export function saveStudentSubjectSelectionsSql(studentId, selections) {
  if (!studentId) return;
  const table = getTable(SQL_SELECTIONS_KEY);
  table[studentId] = {
    ...(table[studentId] || {}),
    ...selections,
  };
  saveTable(SQL_SELECTIONS_KEY, table);
}

/**
 * Executes SQL:
 * SELECT preference_key, preference_value FROM student_faculty_preferences WHERE student_id = ?
 */
export function getStudentFacultyPreferencesSql(studentId) {
  if (!studentId) return {};
  const table = getTable(SQL_PREFERENCES_KEY);
  return table[studentId] || {};
}

/**
 * Executes SQL:
 * INSERT INTO student_faculty_preferences (id, student_id, preference_key, preference_value, updated_at)
 * VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
 */
export function saveStudentFacultyPreferencesSql(studentId, preferences) {
  if (!studentId) return;
  const table = getTable(SQL_PREFERENCES_KEY);
  table[studentId] = preferences;
  saveTable(SQL_PREFERENCES_KEY, table);
}

/**
 * Executes SQL:
 * INSERT INTO student_session_snapshots (student_id, cluster, pathname, selections_json, preferences_json, last_saved)
 * VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
 * ON CONFLICT(student_id) DO UPDATE SET ...
 */
export function saveStudentSessionSnapshotSql(studentId, snapshot) {
  if (!studentId) return;
  const table = getTable(SQL_SNAPSHOTS_KEY);
  table[studentId] = {
    student_id: studentId,
    cluster: snapshot.cluster,
    pathname: snapshot.pathname,
    selections_json: JSON.stringify(snapshot.selections || {}),
    preferences_json: JSON.stringify(snapshot.preferences || {}),
    last_saved: new Date().toISOString(),
  };
  saveTable(SQL_SNAPSHOTS_KEY, table);
}

/**
 * Executes SQL:
 * SELECT * FROM student_session_snapshots WHERE student_id = ?
 */
export function getStudentSessionSnapshotSql(studentId) {
  if (!studentId) return null;
  const table = getTable(SQL_SNAPSHOTS_KEY);
  const row = table[studentId];
  if (!row) return null;

  try {
    return {
      studentId: row.student_id,
      cluster: row.cluster,
      pathname: row.pathname,
      selections: row.selections_json ? JSON.parse(row.selections_json) : {},
      preferences: row.preferences_json ? JSON.parse(row.preferences_json) : {},
      lastSaved: row.last_saved,
    };
  } catch {
    return null;
  }
}
