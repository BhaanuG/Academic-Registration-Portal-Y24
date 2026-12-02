import { createContext, useMemo, useState } from "react";
import { clearSession, createSession, getAuthenticatedStudent } from "../services/authService";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [studentId, setStudentId] = useState(getAuthenticatedStudent);
  const [showGuidelines, setShowGuidelines] = useState(false);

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
        clearSession();
        setStudentId(null);
        setShowGuidelines(false);
      },
    }),
    [studentId, showGuidelines],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
