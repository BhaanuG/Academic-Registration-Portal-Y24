import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { request } from "../services/request";
import { hydrateStudent } from "../services/studentData";
import { hydrateAcademicData } from "../services/academicData";
import SetPassword from "../pages/SetPassword";
import { flushRegistration, hydrateRegistration } from "../services/registrationService";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [showGuidelines, setShowGuidelines] = useState(false);

  // Pages only render once this succeeds, so they never see (or save) empty data.
  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const data = await request("auth");
      hydrateStudent(data.student);
      hydrateAcademicData({ faculty: data.faculty || [], buckets: data.buckets || [] });
      hydrateRegistration(data.student?.username, data.registration);
      setUser(data.user);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const value = useMemo(
    () => ({
      studentId: user?.username || null,
      user,
      reload: load,
      showGuidelines,
      dismissGuidelines: () => setShowGuidelines(false),
      async signIn() {
        setShowGuidelines(true);
        await load();
      },
      async signOut() {
        if (!(await flushRegistration()) && !window.confirm("Your latest changes could not be saved. Sign out and lose them?")) return;
        await request("auth", { method: "DELETE" });
        hydrateStudent(null);
        hydrateRegistration(null);
        setUser(null);
        setShowGuidelines(false);
      },
    }),
    [user, showGuidelines, load],
  );

  return (
    <AuthContext.Provider value={value}>
      {status === "ready" ? (
        user?.mustChangePassword ? <SetPassword /> : children
      ) : (
        <div className="min-h-dvh flex flex-col items-center justify-center bg-slate-50 gap-2" role="status">
          <div className="text-xl font-black tracking-[0.22em] text-slate-900">K L E F</div>
          {status === "loading" ? (
            <div className="text-sm font-serif text-slate-500">Preparing Your Academic Workspace...</div>
          ) : (
            <>
              <div className="text-sm font-serif text-slate-600">The portal could not be reached.</div>
              <button type="button" className="primary-btn" onClick={load}>Try again</button>
            </>
          )}
        </div>
      )}
    </AuthContext.Provider>
  );
}
