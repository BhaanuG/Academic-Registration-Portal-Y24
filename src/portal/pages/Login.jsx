import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import Brand from "../components/common/Brand";
import PasswordInput from "../components/common/PasswordInput";
import PortalFooter from "../components/layout/PortalFooter";
import { useAuth } from "../hooks/useAuth";
import { useAutoClear } from "../hooks/useAutoClear";
import { request } from "../services/request";
import { findStudentById } from "../services/studentData";
import { getRegistration } from "../services/registrationService";
import { HOME, portalPath } from "../utils/routes";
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
        ? "/3-2/Admin/G-Bhaanu-Sai/Dashboard.php"
        : getRegistration(user.username).lastRoute ||
          portalPath(user.username, findStudentById(user.username)?.name, "overview");
    navigate(destination, { replace: true });
  }, [user, navigate]);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  useAutoClear(error, () => setError(""));
  const [showPasswordSupport, setShowPasswordSupport] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!isValidStudentId(studentId)) {
      return setError("University ID must contain exactly 10 digits.");
    }
    if (!password) return setError("Enter your account password.");
    setError("");
    setSubmitting(true);
    try {
      signIn(await request("auth", { method: "POST", body: { username: studentId, password } }));
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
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
            <img className="login-dept-logo" src="/assets/cse2-logo.png" width="1200" height="231" alt="KL University, CSE-2, Computer Science and Engineering" />
            <p className="eyebrow">Portal Access</p>
            <h2>Sign in to continue</h2>

            <form onSubmit={submit} className="login-form">
              <label>
                University ID
                <input
                  inputMode="text"
                  autoComplete="username"
                  maxLength={10}
                  value={studentId}
                  onChange={(e) => {
                    const clean = e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
                    setStudentId(clean);
                    setPassword("");
                    setError("");
                  }}
                  placeholder="Enter Your Registration Number"
                />
              </label>

              <label>
                Password
                <PasswordInput
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter account password"
                  autoComplete="current-password"
                  required
                />
                <small className="field-help-text">First time here? Use the first password the department told you. You can change it in My Profile.</small>
              </label>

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
      <PortalFooter returnTo={HOME} />
      {showPasswordSupport && (
        <PasswordSupportModal onClose={() => setShowPasswordSupport(false)} />
      )}
    </div>
  );
}
