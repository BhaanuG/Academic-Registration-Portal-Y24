import { useEffect, useState } from "react";
import { Check, Copy, KeyRound, RefreshCw, Search, X } from "lucide-react";
import OverlayPortal from "../../components/common/OverlayPortal";
import { request } from "../../services/request";

/** Enter a Student ID to see what an admin needs to help that student sign in, password included. */
export default function StudentLoginDialog({ students, onClose }) {
  const [studentId, setStudentId] = useState("");
  const [password, setPassword] = useState(undefined); // undefined: loading, null: cannot be shown
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [resetting, setResetting] = useState(false);
  const student = students.find((s) => s.username === studentId);

  useEffect(() => {
    setPassword(undefined);
    setError("");
    setCopied(false);
    if (!student) return;
    let current = true; // an answer for an ID that has since been changed is ignored
    request(`students?id=${student.username}`).then(
      (data) => current && setPassword(data.password),
      (err) => current && setError(err.message),
    );
    return () => {
      current = false;
    };
  }, [student?.username]);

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
    if (!window.confirm(`Replace the password of ${student.name} with their mobile number? They will be signed out everywhere.`)) return;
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

  const details = student && [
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
              <p>For administrators only. Share the password only with this student.</p>
            </div>
            <button type="button" className="drawer-close-btn" onClick={onClose} aria-label="Close dialog"><X size={18} /></button>
          </div>

          <div className="admin-confirm-body">
            <label htmlFor="student-login-id" className="admin-field-label">Student ID *</label>
            <div className="admin-field-input-wrap">
              <Search size={16} className="admin-field-icon" />
              <input
                id="student-login-id"
                className="admin-text-input"
                placeholder="Enter the 10-digit Student ID"
                inputMode="numeric"
                autoComplete="off"
                autoFocus
                maxLength={10}
                value={studentId}
                onChange={(e) => setStudentId(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            {studentId.length === 10 && !student && <p className="form-error" role="alert">No student has the ID {studentId}.</p>}

            {student && (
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
                    <span className="flex min-w-0 items-center gap-2">
                      <strong className="student-login-password select-all break-all text-right !normal-case">{password}</strong>
                      <button type="button" className="admin-action-icon-btn shrink-0" onClick={copy} aria-label="Copy password" title="Copy password">
                        {copied ? <Check size={15} /> : <Copy size={15} />}
                      </button>
                    </span>
                  ) : (
                    <strong className="text-right">{password === null ? "Not available" : error ? "—" : "Loading…"}</strong>
                  )}
                </div>
              </div>
            )}
            {student && password === null && (
              <p className="admin-confirm-disclaimer">
                This password was chosen before passwords could be shown here. Reset it, or it will appear once the student changes it again.
              </p>
            )}
            {error && <p className="form-error" role="alert">{error}</p>}
          </div>

          <div className="admin-confirm-actions">
            <button type="button" className="secondary-btn" onClick={onClose}>Close</button>
            {student && password === null && (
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
