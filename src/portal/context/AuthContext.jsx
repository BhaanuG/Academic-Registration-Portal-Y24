import { createContext, useEffect, useMemo, useState } from "react";
import { clearSession, createSession, getAuthenticatedStudent } from "../services/authService";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [studentId, setStudentId] = useState(getAuthenticatedStudent);
  const [showGuidelines, setShowGuidelines] = useState(false);

  useEffect(() => {
    if (studentId) return;
    let active = true;
    fetch("/portal-api/auth")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.user?.username) {
          createSession(data.user.username, data.user.role);
          setStudentId(data.user.username);
        }
      })
      .catch(() => {});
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
        fetch("/portal-api/auth", { method: "DELETE" }).catch(() => {});
        clearSession();
        setStudentId(null);
        setShowGuidelines(false);
      },
    }),
    [studentId, showGuidelines],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
