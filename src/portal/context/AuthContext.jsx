import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { request } from "../services/request";
import { hydrateStudent } from "../services/studentData";
import { hydrateAcademicData } from "../services/academicData";
import { HOME } from "../utils/routes";
import { flushRegistration, hydrateRegistration } from "../services/registrationService";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [showGuidelines, setShowGuidelines] = useState(false);

  // Pages only render once this succeeds, so they never see (or save) empty data.
  const open = useCallback((data) => {
    hydrateStudent(data.student);
    hydrateAcademicData({ faculty: data.faculty || [], buckets: data.buckets || [] });
    hydrateRegistration(data.student?.username, data.registration);
    setUser(data.user);
    setStatus("ready");
  }, []);

  const signedIn = useRef(false);
  const load = useCallback(async () => {
    // Only the sign-in page can be shown before we know who this is.
    const onSignInPage = ["/", HOME].includes(window.location.pathname);
    setStatus(onSignInPage ? "ready" : "loading");
    try {
      const data = await request("auth");
      if (!signedIn.current) open(data); // else the sign-in form was quicker than this check
    } catch {
      if (!onSignInPage) setStatus("error");
    }
  }, [open]);

  useEffect(() => {
    load();
  }, [load]);

  const value = useMemo(
    () => ({
      studentId: user?.username || null,
      user,
      showGuidelines,
      dismissGuidelines: () => setShowGuidelines(false),
      signIn(data) {
        signedIn.current = true;
        setShowGuidelines(true);
        open(data);
      },
      async signOut() {
        if (!(await flushRegistration()) && !window.confirm("Your latest changes could not be saved. Sign out and lose them?")) return;
        await request("auth", { method: "DELETE" });
        signedIn.current = false;
        hydrateStudent(null);
        hydrateRegistration(null);
        setUser(null);
        setShowGuidelines(false);
      },
    }),
    [user, showGuidelines, open],
  );

  return (
    <AuthContext.Provider value={value}>
      {status === "ready" ? (
        children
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
