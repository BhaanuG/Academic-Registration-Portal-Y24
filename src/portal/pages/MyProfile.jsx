import { useState, useMemo, useEffect } from "react";
import PageHeading from "../components/common/PageHeading";
import PasswordInput from "../components/common/PasswordInput";
import DatePicker from "../components/common/DatePicker";
import { passwordsMatch } from "../utils/validation";
import { findStudentById } from "../services/studentData";
import {
  setStudentCustomPassword,
  getStudentCustomPasswordHash,
  verifyStudentCredential,
  hasCustomPassword,
  DEFAULT_STUDENT_DOB,
} from "../services/authService";
import { CheckCircle2, User, KeyRound, AlertCircle, Shield } from "lucide-react";

export default function Profile({ studentId }) {
  // Load registered student information from data service
  const student = useMemo(() => {
    const record = findStudentById(studentId);
    if (record) return record;
    return {
      name: "Student",
      username: studentId || "",
      department: "CSE-2",
      specialization: "",
      batch: "2024-2028",
      year: "3rd Year",
      gender: "—",
      dateOfBirth: DEFAULT_STUDENT_DOB,
      residencyStatus: "—",
      parentName: "—",
      parentPhoneNumber: "—",
      universityEmail: studentId ? `${studentId}@kluniversity.in` : "—",
      mobileNumber: "—",
      counselor: {
        employeeId: "—",
        name: "—",
        designation: "—",
        mobileNumber: "—",
        email: "—",
      },
    };
  }, [studentId]);

  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordStatus, setPasswordStatus] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const [serverDobReset, setServerDobReset] = useState(null);

  useEffect(() => {
    let active = true;
    if (!studentId) return;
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
  }, [studentId, passwordStatus]);

  // Check whether the student has already customized their password
  const isCustomized = useMemo(() => {
    if (serverDobReset) return false;
    return hasCustomPassword(studentId);
  }, [studentId, passwordStatus, serverDobReset]);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setIsUpdating(true);
    setPasswordStatus("");
    setPasswordMessage("");

    try {
      const hasCustom = Boolean(getStudentCustomPasswordHash(studentId)) || isCustomized;

      // Verify current password credential via secure SHA-256 hash check
      const isValid = await verifyStudentCredential(studentId, currentPassword, hasCustom);
      if (!isValid) {
        setPasswordStatus("error");
        setPasswordMessage(
          hasCustom
            ? "Current password entered is incorrect."
            : "Current password does not match default credential (YYYY-MM-DD, e.g. 2007-01-01)."
        );
        setIsUpdating(false);
        return;
      }

      if (!passwordsMatch(newPassword, confirmPassword)) {
        setPasswordStatus("error");
        setPasswordMessage("New passwords do not match.");
        setIsUpdating(false);
        return;
      }

      if (newPassword.length < 8) {
        setPasswordStatus("error");
        setPasswordMessage("New password must be at least 8 characters.");
        setIsUpdating(false);
        return;
      }

      // Store hashed password securely and update student record in database
      await setStudentCustomPassword(studentId, newPassword);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordStatus("success");
      setPasswordMessage(
        "Password updated successfully! It has been securely saved and updated in the database. Use your new password on your next login."
      );
    } catch (err) {
      setPasswordStatus("error");
      setPasswordMessage("Failed to update password. Please try again.");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <>
      <PageHeading
        title="My Profile"
        description="Review your verified university enrollment credentials and manage student account security."
      />

      <div className="profile-layout">
        {/* Main Profile Information Form - All 14 Non-Editable Fields */}
        <section className="plain-section profile-card-main">
          <div className="section-title">
            <div className="profile-header-title">
              <div className="profile-avatar-wrap">
                <User size={24} className="text-blue-600" />
              </div>
              <div>
                <h2>Student Information</h2>
              </div>
            </div>
          </div>

          <div className="profile-fields-grid">
            {/* 1. Student Name */}
            <div className="field-block">
              <span className="field-label">Student Name</span>
              <input disabled value={student.name || "—"} readOnly className="field-input readonly font-bold text-slate-900" />
            </div>

            {/* 2. Roll Number */}
            <div className="field-block">
              <span className="field-label">Roll Number</span>
              <input disabled value={student.username || student.studentId || studentId} readOnly className="field-input readonly font-bold text-slate-900" />
            </div>

            {/* 3. Department */}
            <div className="field-block">
              <span className="field-label">Department</span>
              <input disabled value={student.department || "CSE-2"} readOnly className="field-input readonly font-semibold text-slate-900" />
            </div>

            {/* 4. Specialization */}
            <div className="field-block">
              <span className="field-label">Specialization</span>
              <input
                disabled
                value={student.specialization && student.specialization.trim() ? student.specialization : "—"}
                readOnly
                className="field-input readonly font-bold text-slate-900"
              />
            </div>

            {/* 5. Batch */}
            <div className="field-block">
              <span className="field-label">Batch</span>
              <input disabled value={student.batch || "2024–2028"} readOnly className="field-input readonly font-semibold text-slate-900" />
            </div>

            {/* 6. Current Term */}
            <div className="field-block">
              <span className="field-label">Current Term</span>
              <input disabled value="Third Year · Semester 6 (2026–27 EVEN)" readOnly className="field-input readonly font-bold text-slate-900" />
            </div>

            {/* 7. University Email */}
            <div className="field-block">
              <span className="field-label">University Email</span>
              <input disabled value={student.universityEmail || `${studentId}@kluniversity.in`} readOnly className="field-input readonly font-semibold text-slate-900" />
            </div>

            {/* 8. Mobile Number */}
            <div className="field-block">
              <span className="field-label">Mobile Number</span>
              <input disabled value={student.mobileNumber || "—"} readOnly className="field-input readonly font-semibold text-slate-900" />
            </div>

            {/* 9. Gender */}
            <div className="field-block">
              <span className="field-label">Gender</span>
              <input disabled value={student.gender || "—"} readOnly className="field-input readonly font-semibold text-slate-900" />
            </div>

            {/* 10. Residential Status */}
            <div className="field-block">
              <span className="field-label">Residential Status</span>
              <input disabled value={student.residencyStatus || "Day Scholar"} readOnly className="field-input readonly font-semibold text-slate-900" />
            </div>

            {/* 11. Parent / Guardian Name */}
            <div className="field-block">
              <span className="field-label">Parent / Guardian Name</span>
              <input disabled value={student.parentName || "—"} readOnly className="field-input readonly font-bold text-slate-900" />
            </div>

            {/* 12. Parent Contact Number */}
            <div className="field-block">
              <span className="field-label">Parent Contact Number</span>
              <input disabled value={student.parentPhoneNumber || "—"} readOnly className="field-input readonly font-semibold text-slate-900" />
            </div>

            {/* 13. Faculty Counselor */}
            <div className="field-block">
              <span className="field-label">Faculty Counselor</span>
              <input disabled value={student.counselor?.name || "Faculty Counselor"} readOnly className="field-input readonly font-bold text-slate-900" />
            </div>

            {/* 14. Counselor Mobile Number */}
            <div className="field-block">
              <span className="field-label">Counselor Mobile Number</span>
              <input disabled value={student.counselor?.mobileNumber || "—"} readOnly className="field-input readonly font-semibold text-slate-900" />
            </div>
          </div>
        </section>

        {/* Account Security & Password Management */}
        <aside className="account-sidebar">
          <section className="security-card">
            <div className="security-header">
              <div className="security-icon-wrap">
                <KeyRound size={20} className="text-blue-600" />
              </div>
              <div>
                <p className="eyebrow">Account Security</p>
                <h2>Change Password</h2>
              </div>
            </div>

            <p className="security-desc">
              Ensure your account is protected with a secure password containing at least 8 characters.
            </p>

            <form className="security-form" onSubmit={handlePasswordSubmit}>
              {/* Current Password Field */}
              <div className="field-block">
                <span className="field-label">Current Password</span>
                {isCustomized ? (
                  <PasswordInput
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    autoComplete="current-password"
                    placeholder="Enter your current password"
                    required
                  />
                ) : (
                  <DatePicker
                    value={currentPassword}
                    onChange={(val) => setCurrentPassword(val)}
                    label="Current Password"
                  />
                )}
                <small className="field-help-text">
                  {isCustomized
                    ? "Enter your existing password"
                    : "Select your default initial credential date (01 Jan 2007)"}
                </small>
              </div>

              {/* New Password Field */}
              <div className="field-block">
                <span className="field-label">New Password</span>
                <PasswordInput
                  minLength={8}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  autoComplete="new-password"
                  placeholder="Enter new secure password"
                  required
                />
              </div>

              {/* Confirm New Password Field */}
              <div className="field-block">
                <span className="field-label">Confirm New Password</span>
                <PasswordInput
                  minLength={8}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  placeholder="Confirm new password"
                  required
                />
              </div>

              {passwordMessage && (
                <div className={`form-feedback-pill ${passwordStatus}`} role="status">
                  {passwordStatus === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                  <span>{passwordMessage}</span>
                </div>
              )}

              <button type="submit" className="primary-btn w-full" disabled={isUpdating}>
                <span>{isUpdating ? "Updating Password…" : "Update Password"}</span>
              </button>
            </form>
          </section>
        </aside>
      </div>
    </>
  );
}
