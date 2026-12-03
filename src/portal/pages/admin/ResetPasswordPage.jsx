import { useState, useEffect } from "react";
import { Link } from "react-router";
import {
  KeyRound,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Calendar,
  Building,
  Mail,
  Search,
  AlertTriangle,
} from "lucide-react";
import DatePicker from "../../components/common/DatePicker";
import OverlayPortal from "../../components/common/OverlayPortal";
import { readLocalRecord, writeLocalRecord, subscribeToStore } from "../../services/api";
import { findStudentById, updateStudentRecord, updateStudentPasswordInSql } from "../../services/studentData";
import { sha256 } from "../../services/authService";

export default function AdminResetPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [matchedAccount, setMatchedAccount] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [notFound, setNotFound] = useState(false);

  // Password field for student DOB reset
  const [dobPassword, setDobPassword] = useState("");

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showLoginLookupModal, setShowLoginLookupModal] = useState(false);
  const [lookupId, setLookupId] = useState("");
  const [lookupServerDob, setLookupServerDob] = useState(null);
  const [lookupServerCred, setLookupServerCred] = useState(null);
  const [, setStoreTick] = useState(0);

  useEffect(() => {
    return subscribeToStore(() => setStoreTick((t) => t + 1));
  }, []);

  useEffect(() => {
    let active = true;
    const clean = lookupId.trim();
    if (clean.length !== 10) {
      setLookupServerDob(null);
      setLookupServerCred(null);
      return;
    }
    fetch(`/portal-api/auth?checkDob=${encodeURIComponent(clean)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active) setLookupServerDob(data?.dateOfBirth || null);
      })
      .catch(() => {
        if (active) setLookupServerDob(null);
      });
    fetch(`/portal-api/auth?checkCred=${encodeURIComponent(clean)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active) setLookupServerCred(data?.cred || null);
      })
      .catch(() => {
        if (active) setLookupServerCred(null);
      });
    return () => {
      active = false;
    };
  }, [lookupId]);

  // Perform search / lookup when identifier changes
  useEffect(() => {
    const cleanId = identifier.trim();
    if (!cleanId) {
      setMatchedAccount(null);
      setNotFound(false);
      setDobPassword("");
      setMessage(null);
      return;
    }

    setIsSearching(true);
    setNotFound(false);

    // Look up student from live store first, then database
    const localStudents = readLocalRecord("klef-admin-students", []);
    let found = localStudents.find(
      (s) => s.username === cleanId || s.universityEmail?.toLowerCase() === cleanId.toLowerCase()
    );

    if (!found) {
      found = findStudentById(cleanId);
    }

    if (found) {
      setMatchedAccount({
        id: found.id || found.username,
        type: "student",
        identifier: found.username,
        name: found.name || "Student",
        email: found.universityEmail || `${found.username}@kluniversity.in`,
        department: found.department || "Computer Science & Engineering",
        cluster: found.cluster || "Cluster 2",
        dateOfBirth: found.dateOfBirth || "2007-01-01",
        counselor: found.counselor?.name || "Dr. S. Srinivasa Rao",
      });
      setDobPassword(found.dateOfBirth || "2007-01-01");
      setIsSearching(false);
    } else {
      setMatchedAccount(null);
      setNotFound(true);
      setIsSearching(false);
    }
  }, [identifier]);

  const canSubmit = Boolean(matchedAccount && dobPassword);

  const handleInitiateSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setMessage(null);
    setShowConfirmModal(true);
  };

  const handleExecuteReset = async () => {
    setShowConfirmModal(false);
    setIsSubmitting(true);
    setMessage(null);

    const targetId = matchedAccount.identifier;

    try {
      // Update student record's DOB in live admin list
      const localData = readLocalRecord("klef-admin-students", []);
      const updated = localData.map((s) =>
        s.username === targetId ? { ...s, dateOfBirth: dobPassword } : s
      );
      writeLocalRecord("klef-admin-students", updated);

      // Synchronize directly into central database store and clear custom password hash so DOB login is used
      updateStudentRecord(targetId, { dateOfBirth: dobPassword, passwordHash: null });
      updateStudentPasswordInSql(targetId, null);
      const pwMap = readLocalRecord("klef-student-passwords", {});
      if (pwMap && typeof pwMap === "object" && targetId in pwMap) {
        delete pwMap[targetId];
        writeLocalRecord("klef-student-passwords", pwMap);
      }
      writeLocalRecord(`klef-demo-dob-${targetId}`, dobPassword);
      writeLocalRecord(`klef-admin-cred-${targetId}`, null);

      // Persist DOB reset on server so it survives refreshes and works across tabs
      const patchRes = await fetch("/portal-api/auth", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: targetId, dateOfBirth: dobPassword }),
      });
      if (!patchRes.ok) {
        throw new Error("Server rejected DOB reset. Please log out and sign back in as Admin.");
      }

      setMessage({
        type: "success",
        title: "Password Reset Completed",
        text: `Credential updated for ${matchedAccount.name} (${targetId}) in portal database. Student can now log in with the updated Date of Birth (${dobPassword}).`,
      });
    } catch {
      setMessage({
        type: "error",
        title: "Reset Operation Failed",
        text: "Error while resetting student record in database.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="admin-reset-pwd-shell">
      {/* Page Header */}
      <div className="admin-records-header">
        <div>
          <span className="kicker">Access &amp; Security Controls</span>
          <h1 className="admin-page-title">Reset Student Password</h1>
          <p className="admin-page-desc">
            Authorize administrative password resets for enrolled students.
          </p>
        </div>
      </div>

      <div className="admin-reset-single-pane">
        <form onSubmit={handleInitiateSubmit} className="admin-reset-form">
          {/* Field: Student ID only */}
          <div className="admin-reset-field-group">
            <label htmlFor="account-id-input" className="admin-field-label">
              Student ID *
            </label>
            <div className="admin-field-input-wrap">
              <Search size={16} className="admin-field-icon" />
              <input
                id="account-id-input"
                type="text"
                placeholder="Enter Student ID"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="admin-text-input"
                required
                autoComplete="off"
              />
              {isSearching && <RefreshCw size={14} className="admin-field-spinner animate-spin" />}
            </div>
            <span className="admin-field-helper">
              Enter the student's 10-digit roll number to retrieve student records.
            </span>
          </div>

          {/* Target Account Identification Card */}
          {matchedAccount && (
            <div className="admin-account-card">
              <div className="admin-account-details">
                <div className="admin-account-head">
                  <strong className="admin-account-name">{matchedAccount.name}</strong>
                  <span className="admin-account-id-chip">{matchedAccount.identifier}</span>
                </div>
                <div className="admin-account-meta-grid">
                  <div className="admin-meta-item">
                    <Mail size={12} className="text-slate-400" />
                    <span>{matchedAccount.email}</span>
                  </div>
                  <div className="admin-meta-item">
                    <Building size={12} className="text-slate-400" />
                    <span>{matchedAccount.department}</span>
                  </div>
                  {matchedAccount.cluster && (
                    <div className="admin-meta-item">
                      <span className="admin-mini-chip">{matchedAccount.cluster}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="admin-account-verified" title="Account Verified">
                <CheckCircle size={18} className="text-emerald-600" />
              </div>
            </div>
          )}

          {/* Not Found Warning */}
          {notFound && identifier.trim().length >= 3 && !matchedAccount && (
            <div className="admin-not-found-banner">
              <AlertCircle size={16} />
              <span>No registered student record matches "{identifier}". Please verify the ID.</span>
            </div>
          )}

          {/* Student DOB Policy DatePicker */}
          <div className="admin-reset-field-group">
            <label className="admin-field-label">
              Institutional Policy: Reset to Date of Birth (YYYY-MM-DD) *
            </label>
            <div className="admin-datepicker-wrapper">
              <DatePicker
                value={dobPassword}
                onChange={(val) => setDobPassword(val)}
                label="Date of Birth"
              />
            </div>
            {dobPassword && (
              <div className="admin-dob-preview">
                <Calendar size={14} className="text-amber-700" />
                <span>
                  Target credential will be reset to: <strong>{dobPassword}</strong>
                </span>
              </div>
            )}
          </div>

          {/* Status Alert Banner */}
          {message && (
            <div
              className={`admin-feedback-banner ${message.type === "success" ? "feedback-success" : "feedback-error"
                }`}
            >
              {message.type === "success" ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
              <div className="admin-feedback-body">
                <strong>{message.title}</strong>
                <p>{message.text}</p>
              </div>
            </div>
          )}

          {/* Form Actions */}
          <div className="admin-reset-actions">
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                setIdentifier("");
                setMatchedAccount(null);
                setDobPassword("");
                setMessage(null);
              }}
              disabled={isSubmitting || (!identifier && !message)}
            >
              Clear Form
            </button>

            <button
              type="submit"
              className="primary-btn"
              disabled={isSubmitting || !canSubmit}
              style={{
                opacity: canSubmit ? 1 : 0.6,
                cursor: canSubmit ? "pointer" : "not-allowed",
              }}
            >
              <RefreshCw size={16} className={isSubmitting ? "animate-spin" : ""} />
              <span>{isSubmitting ? "Applying Reset…" : "Confirm Password Reset"}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && matchedAccount && (
        <OverlayPortal>
          <div className="student-detail-drawer-scrim">
            <div
              className="admin-confirm-dialog"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              <div className="admin-confirm-header">
                <div className="admin-confirm-icon-wrap">
                  <AlertTriangle size={24} className="text-amber-600" />
                </div>
                <div>
                  <h2>Confirm Credential Reset</h2>
                  <p>This administrative action will immediately alter authentication credentials.</p>
                </div>
              </div>

              <div className="admin-confirm-body">
                <div className="admin-confirm-summary-box">
                  <div className="admin-confirm-row">
                    <span>Target Student:</span>
                    <strong>{matchedAccount.name}</strong>
                  </div>
                  <div className="admin-confirm-row">
                    <span>Student ID:</span>
                    <strong>{matchedAccount.identifier}</strong>
                  </div>
                  <div className="admin-confirm-row">
                    <span>New Credential:</span>
                    <strong className="font-mono text-amber-800">{dobPassword}</strong>
                  </div>
                </div>
                <p className="admin-confirm-disclaimer">
                  The student will authenticate using this Date of Birth on their next login.
                </p>
              </div>

              <div className="admin-confirm-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setShowConfirmModal(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="primary-btn danger-override"
                  onClick={handleExecuteReset}
                  disabled={isSubmitting}
                >
                  <KeyRound size={16} />
                  <span>Confirm &amp; Overwrite Password</span>
                </button>
              </div>
            </div>
          </div>
        </OverlayPortal>
      )}

      <div className="mt-32 pb-12 flex justify-center">
        <button
          type="button"
          className="primary-btn"
          onClick={() => {
            setLookupId("");
            setShowLoginLookupModal(true);
          }}
        >
          Login to Student ID
        </button>
      </div>

      {showLoginLookupModal && (
        <OverlayPortal>
          <div
            className="admin-confirm-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
            onClick={() => setShowLoginLookupModal(false)}
          >
            <div
              className="admin-confirm-modal w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="admin-confirm-header">
                <div className="admin-confirm-icon">
                  <KeyRound size={24} />
                </div>
                <div>
                  <h2>Login to Student ID</h2>
                </div>
              </div>

              <div className="admin-confirm-body">
                <div className="mb-4">
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                    Student ID
                  </label>
                  <input
                    type="text"
                    maxLength={10}
                    value={lookupId}
                    onChange={(e) => setLookupId(e.target.value.replace(/\D/g, ""))}
                    placeholder="Enter 10-digit Student ID"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                    autoFocus
                  />
                </div>

                {lookupId.length === 10 && (() => {
                  const found = findStudentById(lookupId);
                  if (!found) {
                    return (
                      <p className="text-sm text-red-600 font-medium">
                        No student found with ID {lookupId}.
                      </p>
                    );
                  }
                  const customCred = lookupServerCred || readLocalRecord(`klef-admin-cred-${lookupId}`, null);
                  const displayCred = (!lookupServerDob && customCred)
                    ? customCred
                    : (lookupServerDob || found.dateOfBirth || "2007-01-01");
                  const credLabel = (!lookupServerDob && customCred) ? "Password" : "Date of Birth";

                  return (
                    <div className="admin-confirm-summary-box">
                      <div className="admin-confirm-row">
                        <span>Student Name:</span>
                        <strong>{found.name}</strong>
                      </div>
                      <div className="admin-confirm-row">
                        <span>Roll Number:</span>
                        <strong>{found.username}</strong>
                      </div>
                      <div className="admin-confirm-row">
                        <span>Specialization:</span>
                        <strong>{found.specialization || "—"}</strong>
                      </div>
                      <div className="admin-confirm-row">
                        <span>Gender:</span>
                        <strong>{found.gender || "—"}</strong>
                      </div>
                      <div className="admin-confirm-row">
                        <span>Mobile Number:</span>
                        <strong>{found.mobileNumber || "—"}</strong>
                      </div>
                      <div className="admin-confirm-row">
                        <span>Current Password ({credLabel}):</span>
                        <strong className="font-mono text-amber-800">{displayCred}</strong>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="admin-confirm-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setShowLoginLookupModal(false)}
                >
                  Close
                </button>
                <Link to="/KLEF/3-2/GBS.php" className="primary-btn">
                  Go to Login
                </Link>
              </div>
            </div>
          </div>
        </OverlayPortal>
      )}
    </section>
  );
}
