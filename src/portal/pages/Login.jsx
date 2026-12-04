import { useState, useMemo, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { subscribeToStore } from "../services/api";
import Brand from "../components/common/Brand";
import DatePicker from "../components/common/DatePicker";
import PasswordInput from "../components/common/PasswordInput";
import PortalFooter from "../components/layout/PortalFooter";
import { useAuth } from "../hooks/useAuth";
import {
  createSession,
  rememberDateOfBirth,
  hasCustomPassword,
  verifyAdminPassword,
  verifyStudentCredential,
  isAdministratorId,
  DEFAULT_STUDENT_DOB,
} from "../services/authService";
import { findStudentById, hydrateStudents } from "../services/studentData";
import { getLastRoute } from "../services/studentService";
import { portalPath } from "../utils/routes";
import { isValidStudentId } from "../utils/validation";
import PasswordSupportModal from "../components/common/PasswordSupportModal";

export default function Login() {
  const navigate = useNavigate();
  const { studentId: authedId, signIn } = useAuth();
  const [studentId, setStudentId] = useState("");

  useEffect(() => {
    if (!authedId) return;
    if (authedId === "8897337687") {
      navigate("/KLEF/3-2/Admin/G-Bhaanu-Sai/Dashboard.php", { replace: true });
    } else {
      navigate(portalPath(authedId, "Student", "overview"), { replace: true });
    }
  }, [authedId, navigate]);
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPasswordSupport, setShowPasswordSupport] = useState(false);
  const [storeVersion, setStoreVersion] = useState(0);

  useEffect(() => {
    return subscribeToStore((key) => {
      if (key === "klef-student-passwords" || key === "klef-student-db-overrides") {
        setStoreVersion((v) => v + 1);
      }
    });
  }, []);

  const isFull10Digits = studentId.length === 10;
  const [serverRole, setServerRole] = useState(null);
  const isAdmin = isFull10Digits && serverRole === "admin";
  const [serverDobReset, setServerDobReset] = useState(null);

  useEffect(() => {
    let active = true;
    if (!isFull10Digits) {
      setServerRole(null);
      setServerDobReset(null);
      return;
    }
    fetch(`/portal-api/auth?checkId=${encodeURIComponent(studentId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active) setServerRole(data?.role || null);
      })
      .catch(() => {
        if (active) setServerRole(null);
      });
    fetch(`/portal-api/auth?checkDob=${encodeURIComponent(studentId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active) setServerDobReset(data?.dateOfBirth || null);
      })
      .catch(() => {
        if (active) setServerDobReset(null);
      });
    return () => {
      active = false;
    };
  }, [studentId, isFull10Digits]);

  const studentHasCustomPassword = useMemo(() => {
    if (!isFull10Digits || isAdmin) return false;
    if (serverDobReset) return false;
    return hasCustomPassword(studentId);
  }, [studentId, isFull10Digits, isAdmin, serverDobReset, storeVersion]);

  // Determine credential input mode dynamically:
  // 1. Admin ID: password field
  // 2. Student ID with changed custom password: password field
  // 3. Student ID with default credentials: DOB calendar picker
  const requiresPassword = isAdmin || studentHasCustomPassword;

  const submit = async (event) => {
    event.preventDefault();
    if (!isAdmin && !isValidStudentId(studentId)) {
      return setError("University ID must contain exactly 10 digits.");
    }

    if (isAdmin) {
      if (!password) return setError("Enter the administrator password.");
      const authRes = await fetch("/portal-api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: studentId, password }),
      }).catch(() => null);
      if (!authRes || !authRes.ok) {
        return setError("The administrator password entered is incorrect.");
      }

      setError("");
      createSession(studentId, "admin");
      signIn(studentId);
      navigate("/KLEF/3-2/Admin/G-Bhaanu-Sai/Dashboard.php");
      return;
    }

    const cred = studentHasCustomPassword ? password : dateOfBirth;
    if (!cred) {
      return setError(
        studentHasCustomPassword
          ? "Enter your account password."
          : "Select your date of birth using the calendar."
      );
    }

    const authRes = await fetch("/portal-api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: studentId, password: cred }),
    }).catch(() => null);
    const authData = authRes ? await authRes.json().catch(() => null) : null;
    if (!authRes || !authRes.ok || !authData?.user) {
      return setError(
        authData?.message ||
          (studentHasCustomPassword
            ? "Incorrect password. Please enter the password configured in your profile."
            : "The entered Date of Birth does not match university records.")
      );
    }

    setError("");
    hydrateStudents([authData.user]);
    createSession(studentId, "student");
    const formattedRouteName = (authData.user.name || "Student").trim().replace(/\s+/g, "-");
    if (dateOfBirth) rememberDateOfBirth(studentId, dateOfBirth);
    signIn(studentId);

    // Resume exactly where the student left off if they have a saved session/route
    const savedRoute = getLastRoute(studentId);
    if (savedRoute && savedRoute.startsWith(`/KLEF/3-2/${studentId}/`)) {
      navigate(savedRoute);
    } else {
      navigate(portalPath(studentId, formattedRouteName, "overview"));
    }
  };

  return (
    <div className="login-page !h-dvh !min-h-0 !overflow-hidden">
      <main className="login-shell">
        <section className="login-context">
          <Brand />
          <div className="login-intro">
            <p className="eyebrow">CSE-2 · Academic Year 2026–27</p>
            <h1>Academic Registration Portal</h1>
            <p>
              Select semester subjects, record faculty preferences, and maintain your student
              profile in one focused academic workspace.
            </p>
          </div>
          <div className="term-note">
            <span>Current registration period</span>
            <strong>Semester 6 • Even semester</strong>
          </div>
        </section>

        <section className="login-panel">
          <div className="login-form-wrap">
            <div className="mobile-brand">
              <Brand />
            </div>
            <p className="eyebrow">{isAdmin ? "Admin Access" : "Student Access"}</p>
            <h2>Sign in to continue</h2>

            <form onSubmit={submit} className="login-form">
              <label>
                {isAdmin ? "Admin ID" : "Student ID"}
                <input
                  inputMode="text"
                  autoComplete="username"
                  maxLength={10}
                  value={studentId}
                  onChange={(e) => {
                    const clean = e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
                    setStudentId(clean);
                    setPassword("");
                    setDateOfBirth("");
                    setError("");
                  }}
                  placeholder={isAdmin ? "Enter Admin ID" : "Enter Your Registration Number"}
                />
              </label>

              <div
                className="credential-state"
                key={requiresPassword ? "password-mode" : "dob-calendar-mode"}
              >
                {requiresPassword ? (
                  <label>
                    Password
                    <PasswordInput
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Enter account password"
                      autoComplete="current-password"
                      required
                    />
                  </label>
                ) : (
                  <label className="date-login-field">
                    Date of Birth
                    <DatePicker
                      label="REGISTERED DOB"
                      value={dateOfBirth}
                      onChange={setDateOfBirth}
                    />
                  </label>
                )}
              </div>

              {error && <p className="form-error">{error}</p>}

              <button className="primary-btn wide" type="submit">
                Sign in
              </button>
            </form>

            <div className="login-help">
              <button
                type="button"
                onClick={() => setShowPasswordSupport(true)}
                className="text-btn"
                style={{ borderBottom: 0, fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
              >
                Reset password
              </button>
            </div>
          </div>
        </section>
      </main>
      <PortalFooter returnTo="/" />
      {showPasswordSupport && (
        <PasswordSupportModal onClose={() => setShowPasswordSupport(false)} />
      )}
    </div>
  );
}
