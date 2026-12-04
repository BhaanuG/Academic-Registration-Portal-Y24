import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import Brand from "../components/common/Brand";
import DatePicker from "../components/common/DatePicker";
import PasswordInput from "../components/common/PasswordInput";
import PortalFooter from "../components/layout/PortalFooter";
import { useAuth } from "../hooks/useAuth";
import { request } from "../services/request";
import { findStudentById } from "../services/studentData";
import { getRegistration } from "../services/registrationService";
import { portalPath } from "../utils/routes";
import { isValidStudentId } from "../utils/validation";
import PasswordSupportModal from "../components/common/PasswordSupportModal";

export default function Login() {
  const navigate = useNavigate();
  const { user, signIn } = useAuth();
  const [studentId, setStudentId] = useState("");

  // Already signed in, or just signed in: resume where the user left off.
  useEffect(() => {
    if (!user) return;
    const destination =
      user.role === "admin"
        ? "/KLEF/3-2/Admin/G-Bhaanu-Sai/Dashboard.php"
        : getRegistration(user.username).lastRoute ||
          portalPath(user.username, findStudentById(user.username)?.name, "overview");
    navigate(destination, { replace: true });
  }, [user, navigate]);
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPasswordSupport, setShowPasswordSupport] = useState(false);

  // Which credential field this ID uses; the server decides.
  const [account, setAccount] = useState(null);
  const isAdmin = account?.role === "admin";
  const requiresPassword = Boolean(account?.usesPassword);

  useEffect(() => {
    setAccount(null);
    if (!isValidStudentId(studentId)) return;
    let active = true;
    request(`auth?checkId=${studentId}`)
      .then((data) => active && setAccount(data))
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [studentId]);

  const submit = async (event) => {
    event.preventDefault();
    if (!isValidStudentId(studentId)) {
      return setError("University ID must contain exactly 10 digits.");
    }
    const credential = requiresPassword ? password : dateOfBirth;
    if (!credential) {
      return setError(
        requiresPassword ? "Enter your account password." : "Select your date of birth using the calendar."
      );
    }
    setError("");
    setSubmitting(true);
    try {
      await request("auth", { method: "POST", body: { username: studentId, password: credential } });
      await signIn();
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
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

              <button className="primary-btn wide" type="submit" disabled={submitting}>
                {submitting ? "Signing in…" : "Sign in"}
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
