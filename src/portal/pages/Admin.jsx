import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import {
  BookOpen,
  Boxes,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCog,
  UserRound,
  X,
  ChevronRight,
} from "lucide-react";
import Brand from "../components/common/Brand";

import AdminDashboard from "./admin/DashboardPage";
import StudentsPage from "./admin/StudentsPage";
import FacultyPage from "./admin/FacultyPage";
import BucketsPage from "./admin/BucketsPage";
import CoursesPage from "./admin/CoursesPage";
import AdminsPage from "./admin/AdminsPage";
import AdminProfilePage from "./admin/AdminProfilePage";
import AdminResetPasswordPage from "./admin/ResetPasswordPage";
import RecordModal from "./admin/RecordModal";
import { useAuth } from "../hooks/useAuth";
import { useAutoClear } from "../hooks/useAutoClear";
import { HOME } from "../utils/routes";
import { request } from "../services/request";
import {
  adminNavigation,
  resources,
  singularLabels,
  fields,
  normalizeForm,
  readValue,
} from "./admin/adminConfig";

const iconMap = {
  Dashboard: LayoutDashboard,
  Students: GraduationCap,
  Faculty: UserRound,
  Buckets: Boxes,
  Courses: BookOpen,
  "Reset-Password": KeyRound,
  Admins: UserCog,
  "My-Profile": ShieldCheck,
};

export default function Admin() {
  const { pageName = "Dashboard.php" } = useParams();
  const navigate = useNavigate();
  const cleanPageName = pageName.replace(/\.php$/i, "");
  const active = adminNavigation.some(([key]) => key === cleanPageName) ? cleanPageName : "Dashboard";
  const { user, signOut } = useAuth();
  const isAdmin = user?.role === "admin";
  const admin = user;
  const [data, setData] = useState({ students: [], faculty: [], buckets: [], courses: [], admins: [] });
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const resource = resources[active];
  // An admin's new password is random and shown only once, so that message stays until they leave the page.
  useAutoClear(resource === "admins" && /^(Record saved\. )?Password for/.test(status) ? "" : status, () => setStatus(""));
  useAutoClear(formError, () => setFormError(""));
  const records = data[resource] || [];

  useEffect(() => {
    document.documentElement.classList.add("admin-no-scrollbar");
    return () => {
      document.documentElement.classList.remove("admin-no-scrollbar");
    };
  }, []);

  const load = async () => {
    setLoadingRecords(true);
    try {
      const keys = Object.values(resources);
      const lists = await Promise.all(keys.map((key) => request(key)));
      setData(Object.fromEntries(keys.map((key, i) => [key, lists[i].docs])));
    } catch (err) {
      setStatus(err.message);
    } finally {
      setLoadingRecords(false);
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    load();
    const timer = setInterval(() => {
      if (document.hidden) return;
      request("admins").then(({ docs }) => setData((all) => ({ ...all, admins: docs })), () => {});
    }, 60_000);
    return () => clearInterval(timer);
  }, [isAdmin]);

  useEffect(() => {
    setStatus("");
    setQuery("");
  }, [active]);

  const replaceRecord = (key, doc) =>
    setData((all) => ({
      ...all,
      [key]: all[key].some((r) => r.id === doc.id)
        ? all[key].map((r) => (r.id === doc.id ? doc : r))
        : [doc, ...all[key]],
    }));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return records;
    return records.filter((r) => {
      const searchFields = [
        r.name,
        r.username,
        r.facultyName,
        r.employeeId,
        r.title,
        r.code,
        r.courseCode,
        r.shortName,
      ].filter(Boolean);
      return searchFields.some((f) => String(f).toLowerCase().includes(q));
    });
  }, [records, query]);

  const beginCreate = (targetActive = active) => {
    const initial = {};
    const fieldDefs = fields[targetActive] || [];
    fieldDefs.forEach((field) => {
      const key = Array.isArray(field) ? field[0] : field.name;
      const type = Array.isArray(field) ? field[2] : field.type;
      initial[key] = type === "number" ? 0 : type === "checkbox" ? true : "";
    });
    setForm(initial);
    setFormError("");
    setEditing("new");
  };

  const handleQuickCreate = (targetResourceKey) => {
    navigate(`/3-2/Admin/G-Bhaanu-Sai/${targetResourceKey}.php`);
    setTimeout(() => {
      beginCreate(targetResourceKey);
    }, 50);
  };

  const beginEdit = (record) => {
    if (!record) return;
    const initial = {};
    const fieldDefs = fields[active] || [];
    fieldDefs.forEach((field) => {
      const key = Array.isArray(field) ? field[0] : field.name;
      const type = Array.isArray(field) ? field[2] : field.type;

      // Support direct property or dot notation (e.g., counselor.name)
      const val = key.includes(".")
        ? readValue(record, key)
        : record[key];

      if (val !== undefined && val !== null) {
        if (typeof val === "object" && !Array.isArray(val)) {
          initial[key] = val.id || val.code || val.name || "";
        } else {
          initial[key] = val;
        }
      } else {
        initial[key] = type === "number" ? 0 : type === "checkbox" ? true : "";
      }
    });
    setForm(initial);
    setFormError("");
    setEditing(record);
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    try {
      const isNew = editing === "new";
      const { doc, firstPassword } = await request(isNew ? resource : `${resource}?id=${encodeURIComponent(editing.id)}`, {
        method: isNew ? "POST" : "PUT",
        body: normalizeForm(form, fields[active]),
      });
      replaceRecord(resource, doc);
      setEditing(null);
      setStatus(
        firstPassword
          ? `Record saved. Password for ${doc.username}: ${firstPassword}.`
          : "Record saved.",
      );
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (record) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    try {
      await request(`${resource}?id=${encodeURIComponent(record.id)}`, { method: "DELETE" });
      setData((all) => ({ ...all, [resource]: all[resource].filter((r) => r.id !== record.id) }));
      setStatus("Record deleted.");
    } catch (err) {
      setStatus(err.message);
    }
  };

  const resetPassword = async (record) => {
    const isAdminRecord = resource === "admins";
    if (!window.confirm(`Replace ${record.name}'s password with ${isAdminRecord ? "a new random one" : "their mobile number"}?`)) return;
    try {
      const { doc, firstPassword } = await request("auth", {
        method: "PATCH",
        body: isAdminRecord ? { adminId: record.username } : { studentId: record.username },
      });
      replaceRecord(resource, doc);
      setStatus(`Password for ${record.name} (${record.username}): ${firstPassword}.`);
    } catch (err) {
      setStatus(err.message);
    }
  };

  if (!isAdmin) return <Navigate to={HOME} replace />;

  return (
    <div className="app-shell page-shell-admin">
      {/* Top Application Header identical to Student Portal */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="flex items-center gap-4">
            <button
              type="button"
              className="student-mobile-menu-btn text-slate-300 hover:text-white"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
            <Brand compact />
          </div>

          <div className="portal-title">
            <strong>Academic Registration Portal</strong>
            <span>Central Administration · Administrator Console</span>
          </div>

          <div className="account-menu">
            <div className="account-user-badge">
              <div className="account-avatar-sm">
                <ShieldCheck size={15} />
              </div>
              <div className="account-info-text">
                <span className="account-role-label">Administrator</span>
                <strong className="account-id-label">{admin.name}</strong>
              </div>
            </div>

            <button type="button" className="signout-button" onClick={signOut} title="Sign out" aria-label="Sign out">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* Primary Sub-Navigation Bar matching Student Portal */}
      <nav className={`main-nav ${menuOpen ? "mobile-open" : ""}`} aria-label="Admin navigation">
        <div className="nav-inner">
          {adminNavigation.map(([key, label]) => {
            const Icon = iconMap[key];
            const isActive = active === key;
            return (
              <button
                key={key}
                type="button"
                className={`nav-item-btn ${isActive ? "active" : ""}`}
                onClick={() => {
                  setMenuOpen(false);
                  navigate(`/3-2/Admin/G-Bhaanu-Sai/${key}.php`);
                }}
              >
                <Icon size={16} className={isActive ? "text-blue-600" : "text-slate-400"} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <main className="content admin-content-workspace">
        <div className="page-transition" key={active}>
          {active === "Dashboard" && (
            <AdminDashboard
              summary={data}
              onNavigate={(key) => navigate(`/3-2/Admin/G-Bhaanu-Sai/${key}.php`)}
              onQuickCreate={handleQuickCreate}
              onImported={load}
              ownId={admin.username}
            />
          )}

          {active === "Students" && (
            <StudentsPage
              records={records}
              filtered={filtered}
              query={query}
              setQuery={setQuery}
              loading={loadingRecords}
              status={status}
              onRefresh={load}
              onAdd={() => beginCreate()}
              onEdit={beginEdit}
              onDelete={remove}
              onResetPassword={resetPassword}
            />
          )}

          {active === "Faculty" && (
            <FacultyPage
              records={records}
              filtered={filtered}
              query={query}
              setQuery={setQuery}
              loading={loadingRecords}
              status={status}
              onRefresh={load}
              onAdd={() => beginCreate()}
              onEdit={beginEdit}
              onDelete={remove}
            />
          )}

          {active === "Buckets" && (
            <BucketsPage
              courses={data.courses}
              records={records}
              filtered={filtered}
              query={query}
              setQuery={setQuery}
              loading={loadingRecords}
              status={status}
              onRefresh={load}
              onAdd={() => beginCreate()}
              onEdit={beginEdit}
              onDelete={remove}
            />
          )}

          {active === "Courses" && (
            <CoursesPage
              records={records}
              filtered={filtered}
              query={query}
              setQuery={setQuery}
              loading={loadingRecords}
              status={status}
              onRefresh={load}
              onAdd={() => beginCreate()}
              onEdit={beginEdit}
              onDelete={remove}
            />
          )}

          {active === "Admins" && (
            <AdminsPage
              records={records}
              ownId={admin.username}
              loading={loadingRecords}
              status={status}
              onAdd={() => beginCreate()}
              onEdit={beginEdit}
              onDelete={remove}
              onResetPassword={resetPassword}
            />
          )}

          {active === "Reset-Password" && (
            <AdminResetPasswordPage
              students={data.students}
            />
          )}

          {active === "My-Profile" && (
            <AdminProfilePage admin={admin} />
          )}
        </div>
      </main>

      {editing && (
        <RecordModal
          editing={editing}
          active={active}
          singularLabel={singularLabels[active]}
          fields={fields[active]}
          form={form}
          setForm={setForm}
          buckets={data.buckets}
          onSave={save}
          error={formError}
          saving={saving}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
