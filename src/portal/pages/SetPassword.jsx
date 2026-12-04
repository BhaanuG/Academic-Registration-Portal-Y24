import { useState } from "react";
import Brand from "../components/common/Brand";
import PasswordInput from "../components/common/PasswordInput";
import { useAuth } from "../hooks/useAuth";
import { request } from "../services/request";
import { passwordsMatch } from "../utils/validation";

/** Shown instead of the portal until a one-time password has been replaced. */
export default function SetPassword() {
  const { studentId, reload, signOut } = useAuth();
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!passwordsMatch(newPassword, confirmation)) return setError("The passwords do not match.");
    setError("");
    setSaving(true);
    try {
      await request("auth", { method: "PUT", body: { newPassword } });
      await reload();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="reset-page">
      <main className="reset-screen">
        <section className="reset-card">
          <Brand />
          <div>
            <p className="eyebrow">First sign-in · {studentId}</p>
            <h1>Choose your password</h1>
            <p>Your one-time password stops working once you save this.</p>
          </div>
          <form className="reset-form" onSubmit={submit}>
            <label>
              New password
              <PasswordInput
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>
            <label>
              Confirm password
              <PasswordInput
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                placeholder="Enter it again"
                autoComplete="new-password"
                required
              />
            </label>
            {error && <p className="form-message error" role="alert">{error}</p>}
            <button className="primary-btn wide" type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save and continue"}
            </button>
          </form>
          <button className="text-btn" type="button" onClick={signOut}>Sign out</button>
        </section>
      </main>
    </div>
  );
}
