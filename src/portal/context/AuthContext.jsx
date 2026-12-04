import { createContext, useEffect, useMemo, useState } from "react";
import { clearSession, createSession, getAuthenticatedStudent } from "../services/authService";
import { hydrateStudents } from "../services/studentData";
import { hydrateAcademicData } from "../services/academicData";
import { writeLocalRecord } from "../services/api";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [studentId, setStudentId] = useState(getAuthenticatedStudent);
  const [showGuidelines, setShowGuidelines] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const [authChecked, setAuthChecked] = useState(() => Boolean(getAuthenticatedStudent()));

  useEffect(() => {
    if (authChecked && (!studentId || dataReady)) return;
    const timer = setTimeout(() => {
      setAuthChecked(true);
      setDataReady(true);
    }, 3000);
    return () => clearTimeout(timer);
  }, [authChecked, studentId, dataReady]);

  useEffect(() => {
    if (studentId) {
      setAuthChecked(true);
      return;
    }
    let active = true;
    fetch("/portal-api/auth")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user?.username) {
          createSession(data.user.username, data.user.role);
          setStudentId(data.user.username);
        }
      })
      .catch(() => { })
      .finally(() => {
        if (active) setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, [studentId]);

  useEffect(() => {
    if (!studentId) {
      setDataReady(false);
      return;
    }
    let active = true;
    setDataReady(false);
    fetch("/portal-api/auth?bootstrap=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.students?.length) {
          hydrateStudents(data.students);
          writeLocalRecord("klef-admin-students", data.students, true);
        }
        if (data.faculty?.length || data.buckets?.length) {
          hydrateAcademicData({ faculty: data.faculty || [], buckets: data.buckets || [] });
          if (data.faculty?.length) writeLocalRecord("klef-admin-faculty", data.faculty, true);
          if (data.buckets?.length) {
            writeLocalRecord("klef-admin-buckets", data.buckets, true);
            const courses = data.buckets.flatMap((b) =>
              (b.subjects || []).map((s) => ({
                ...s,
                id: s.code,
                courseCode: s.code,
                bucket: b.id,
                active: true,
              }))
            );
            writeLocalRecord("klef-admin-courses", courses, true);
          }
        }
      })
      .catch(() => { })
      .finally(() => {
        if (active) setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, [studentId]);

  const value = useMemo(
    () => ({
      studentId,
      showGuidelines,
      dismissGuidelines() {
        setShowGuidelines(false);
      },
      signIn(nextStudentId) {
        createSession(nextStudentId);
        setStudentId(nextStudentId);
        setShowGuidelines(true);
      },
      signOut() {
        fetch("/portal-api/auth", { method: "DELETE" }).catch(() => { });
        clearSession();
        setStudentId(null);
        setShowGuidelines(false);
      },
    }),
    [studentId, showGuidelines],
  );

  return (
    <AuthContext.Provider value={value}>
      {(!authChecked || (studentId && !dataReady)) ? (
        <div className="min-h-dvh flex flex-col items-center justify-center bg-slate-50 gap-2">
          <div className="text-xl font-black tracking-[0.22em] text-slate-900">K L E F</div>
          <div className="text-sm font-serif text-slate-500">Preparing Your Academic Workspace...</div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}
