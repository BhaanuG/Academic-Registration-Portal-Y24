import { User, ShieldCheck, Lock } from "lucide-react";

export default function AdminProfilePage({ admin }) {
  const profile = {
    name: admin?.name || "G. Bhaanu Sai",
    username: admin?.username || "98494XXXXX",
    email: admin?.email || "Bhaanugali@gmail.com",
    phone: admin?.phone || "+91 88973 37687",
    designation: "Assistant Director of Academic Registration",
    department: "Office of the Registrar / Computer Science & Engineering",
    campus: "KLEF Green Fields, Vaddeswaram",
    role: "System Administrator",
    accessLevel: "Full Registration Central Administration",
    lastLogin: "Active Now",
    mfaStatus: "Enabled (TOTP / SMS)",
    sessionTimeout: "4 Hours",
    auditId: "ADM-SEC-8897",
  };

  const initials = profile.name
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
          <p>Official university administrator credentials and system access details (read-only).</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-600">
          <Lock size={13} />
          <span>Read-Only Profile</span>
        </div>
      </div>

      <div className="admin-profile-card">
        <div className="admin-profile-monogram" aria-hidden="true">
          {initials}
        </div>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
              <ShieldCheck size={12} /> {profile.role}
            </span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900">{profile.name}</h2>
          <p>{profile.designation} · {profile.department}</p>

          <dl>
            <div>
              <dt>Admin ID</dt>
              <dd>{profile.username}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{profile.email}</dd>
            </div>
            <div>
              <dt>Contact Number</dt>
              <dd>{profile.phone}</dd>
            </div>
            <div>
              <dt>Campus</dt>
              <dd>{profile.campus}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            <User size={14} className="text-blue-600" />
            <span>Access &amp; Security</span>
          </div>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Access Level</dt>
              <dd className="font-semibold text-slate-900 text-right">{profile.accessLevel}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">MFA Status</dt>
              <dd className="font-semibold text-emerald-700">{profile.mfaStatus}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Audit ID</dt>
              <dd className="font-mono font-semibold text-slate-800">{profile.auditId}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            <ShieldCheck size={14} className="text-amber-600" />
            <span>Session Information</span>
          </div>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Session Status</dt>
              <dd className="font-semibold text-emerald-700">{profile.lastLogin}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Session Timeout</dt>
              <dd className="font-semibold text-slate-900">{profile.sessionTimeout}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Department</dt>
              <dd className="font-semibold text-slate-900 text-right">{profile.department}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
