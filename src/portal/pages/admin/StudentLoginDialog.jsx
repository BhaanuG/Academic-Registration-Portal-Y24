import { useEffect, useState } from "react";
import { Check, Copy, KeyRound, RefreshCw, X } from "lucide-react";
import OverlayPortal from "../../components/common/OverlayPortal";
import { request } from "../../services/request";

/** The details an admin needs to help a student sign in. */
export default function StudentLoginDialog({ student, onClose }) {
  const [password, setPassword] = useState(undefined); // undefined: loading, null: chosen by the student
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    request(`students?id=${student.username}`).then((data) => setPassword(data.password), (err) => setError(err.message));
  }, [student.username]);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy. Select the password and copy it yourself.");
    }
  };

  const reset = async () => {
    if (!window.confirm(`Replace the password ${student.name} chose with their mobile number? They will be signed out everywhere.`)) return;
    setResetting(true);
    setError("");
    try {
      setPassword((await request("auth", { method: "PATCH", body: { studentId: student.username } })).firstPassword);
    } catch (err) {
      setError(err.message);
    } finally {
      setResetting(false);
    }
  };

  const details = [
    ["Student Name", student.name],
    ["Roll Number", student.username],
    ["Specialization", student.specialization],
    ["Gender", student.gender],
    ["Mobile Number", student.mobileNumber],
  ];

  return (
    <OverlayPortal>
      <div className="student-detail-drawer-scrim" onClick={onClose}>
        <div className="admin-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="student-login-title" onClick={(e) => e.stopPropagation()}>
          <div className="admin-confirm-header">
            <div className="admin-confirm-icon-wrap"><KeyRound size={22} className="text-amber-600" /></div>
            <div className="flex-1">
              <h2 id="student-login-title">Login with Student ID</h2>
              <p>Share the password only with this student.</p>
            </div>
            <button type="button" className="drawer-close-btn" onClick={onClose} aria-label="Close dialog"><X size={18} /></button>
          </div>

          <div className="admin-confirm-body">
            <div className="admin-confirm-summary-box">
              {details.map(([label, value]) => (
                <div key={label} className="admin-confirm-row">
                  <span>{label}:</span>
                  <strong className="text-right">{value || "—"}</strong>
                </div>
              ))}
              <div className="admin-confirm-row">
                <span>Password:</span>
                {password ? (
                  <span className="flex items-center gap-2">
                    <strong className="student-login-password select-all">{password}</strong>
                    <button type="button" className="admin-action-icon-btn" onClick={copy} aria-label="Copy password" title="Copy password">
                      {copied ? <Check size={15} /> : <Copy size={15} />}
                    </button>
                  </span>
                ) : (
                  <strong className="text-right">{password === null ? "Changed by the student" : error ? "—" : "Loading…"}</strong>
                )}
              </div>
            </div>
            {password === null && (
              <p className="admin-confirm-disclaimer">
                The student chose their own password. It is stored encrypted, so nobody can see it. Reset it to get one you can copy.
              </p>
            )}
            {error && <p className="form-error" role="alert">{error}</p>}
          </div>

          <div className="admin-confirm-actions">
            <button type="button" className="secondary-btn" onClick={onClose}>Close</button>
            {password === null && (
              <button type="button" className="primary-btn" onClick={reset} disabled={resetting}>
                <RefreshCw size={16} className={resetting ? "animate-spin" : ""} />
                <span>Reset to Mobile Number</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </OverlayPortal>
  );
}
