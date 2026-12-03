import { useState } from "react";
import PageHeading from "../../components/common/PageHeading";
import PasswordInput from "../../components/common/PasswordInput";
import { User, KeyRound, CheckCircle2, AlertCircle } from "lucide-react";

export default function AdminProfilePage({ admin }) {
  const name = admin?.name || "G. Bhaanu Sai";
  const email = admin?.email || "Bhaanugali@gmail.com";
  const phone = admin?.phone || "+91 88973 37687";

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState("");
  const [message, setMessage] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setStatus("");
    setMessage("");
    if (newPassword !== confirmPassword) {
      setStatus("error");
      setMessage("New passwords do not match.");
      return;
    }
    if (newPassword.length < 8) {
      setStatus("error");
      setMessage("New password must be at least 8 characters.");
      return;
    }
    setIsUpdating(true);
    try {
      const res = await fetch("/portal-api/auth", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "changeAdminPassword", currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus("error");
        setMessage(data?.message || "Failed to update password.");
      } else {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setStatus("success");
        setMessage("Password updated successfully! Use your new password on your next login.");
      }
    } catch {
      setStatus("error");
      setMessage("Failed to update password. Please try again.");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <>
      <PageHeading
        title="My Profile"
        description="Review your verified administrator account details."
      />

      <div className="profile-layout">
        <section className="plain-section profile-card-main">
        <div className="section-title">
          <div className="profile-header-title">
            <div className="profile-avatar-wrap">
              <User size={24} className="text-blue-600" />
            </div>
            <div>
              <h2>Administrator Information</h2>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="field-block">
            <span className="field-label">Name</span>
            <input disabled value={name} readOnly className="field-input readonly font-bold text-slate-900" />
          </div>

          <div className="field-block">
            <span className="field-label">Email</span>
            <input disabled value={email} readOnly className="field-input readonly font-semibold text-slate-900" />
          </div>

          <div className="field-block">
            <span className="field-label">Phone</span>
            <input disabled value={phone} readOnly className="field-input readonly font-semibold text-slate-900" />
          </div>
        </div>
      </section>

      <section className="plain-section profile-card-main">
        <div className="section-title">
          <div className="profile-header-title">
            <div className="profile-avatar-wrap">
              <KeyRound size={22} className="text-blue-600" />
            </div>
            <div>
              <h2>Change Password</h2>
            </div>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-4 max-w-md">
          <div className="field-block">
            <span className="field-label">Current Password</span>
            <PasswordInput
              className="field-input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              required
            />
          </div>
          <div className="field-block">
            <span className="field-label">New Password</span>
            <PasswordInput
              className="field-input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              required
            />
          </div>
          <div className="field-block">
            <span className="field-label">Confirm New Password</span>
            <PasswordInput
              className="field-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              required
            />
          </div>
          <div className="field-block flex items-end">
            <button type="submit" className="primary-btn" disabled={isUpdating}>
              {isUpdating ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>

        {message && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium ${
              status === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {status === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{message}</span>
          </div>
        )}
      </section>
      </div>
    </>
  );
}
