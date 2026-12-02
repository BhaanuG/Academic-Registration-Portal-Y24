import PageHeading from "../../components/common/PageHeading";
import { User } from "lucide-react";

export default function AdminProfilePage({ admin }) {
  const name = admin?.name || "G. Bhaanu Sai";
  const email = admin?.email || "Bhaanugali@gmail.com";
  const phone = admin?.phone || "+91 88973 37687";
  const department = admin?.department || "Central Administration";
  const role = admin?.role || "admin";

  return (
    <>
      <PageHeading
        title="My Profile"
        description="Review your verified administrator account details."
      />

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

        <div className="profile-fields-grid">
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

          <div className="field-block">
            <span className="field-label">Department</span>
            <input disabled value={department} readOnly className="field-input readonly font-semibold text-slate-900" />
          </div>

          <div className="field-block">
            <span className="field-label">Role</span>
            <input disabled value={role} readOnly className="field-input readonly font-bold text-slate-900" />
          </div>
        </div>
      </section>
    </>
  );
}
