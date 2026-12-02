import { ShieldCheck, Lock } from "lucide-react";

export default function AdminProfilePage({ admin }) {
  const name = admin?.name || "G. Bhaanu Sai";
  const email = admin?.email || "Bhaanugali@gmail.com";
  const phone = admin?.phone || "+91 88973 37687";
  const department = admin?.department || "Central Administration";
  const role = admin?.role || "admin";

  const initials = name
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="admin-profile-page">
      <div className="admin-page-title">
        <div>
          <p className="admin-kicker">Administrator Identity</p>
          <h1>My Profile</h1>
          <p>Administrator account details (read-only).</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-600">
          <Lock size={13} />
          <span>Read-Only</span>
        </div>
      </div>

      <div className="admin-profile-card">
        <div className="admin-profile-monogram" aria-hidden="true">
          {initials}
        </div>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
              <ShieldCheck size={12} /> {role}
            </span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900">{name}</h2>
          <p>{department}</p>

          <dl>
            <div>
              <dt>Email</dt>
              <dd>{email}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{phone}</dd>
            </div>
            <div>
              <dt>Department</dt>
              <dd>{department}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{role}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
