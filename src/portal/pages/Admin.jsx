import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import {
  BookOpen,
  Boxes,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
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
import AdminProfilePage from "./admin/AdminProfilePage";
import AdminResetPasswordPage from "./admin/ResetPasswordPage";
import RecordModal from "./admin/RecordModal";
import { getAllStudents, hydrateStudents, updateStudentRecord, deleteStudentRecord, updateStudentPasswordInSql } from "../services/studentData";
import { hydrateAcademicData } from "../services/academicData";
import { readLocalRecord, writeLocalRecord, clearInMemoryStore, subscribeToStore } from "../services/api";
import { sha256 } from "../services/authService";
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
  "My-Profile": ShieldCheck,
};

export default function Admin() {
  const { pageName = "Dashboard.php" } = useParams();
  const navigate = useNavigate();
  const cleanPageName = pageName.replace(/\.php$/i, "");
  const active = adminNavigation.some(([key]) => key === cleanPageName) ? cleanPageName : "Dashboard";
  const [admin, setAdmin] = useState(null);
  const [records, setRecords] = useState([]);
  const [buckets, setBuckets] = useState([]);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [status, setStatus] = useState("");
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [summary, setSummary] = useState({ students: [], faculty: [], buckets: [], courses: [] });
  const resource = resources[active];

  useEffect(() => {
    document.documentElement.classList.add("admin-no-scrollbar");
    return () => {
      document.documentElement.classList.remove("admin-no-scrollbar");
    };
  }, []);

  useEffect(() => {
    return subscribeToStore((key) => {
      if (key && key.startsWith("klef-admin-")) {
        const currentResource = resources[active];
        if (currentResource && key === `klef-admin-${currentResource}`) {
          setRecords(readLocalRecord(key, []));
        }
        loadSummary();
      }
    });
  }, [active]);

  useEffect(() => {
    let activeFlag = true;
    Promise.all([
      fetch("/portal-api/students").then((r) => (r.ok ? r.json() : null)),
      fetch("/portal-api/faculty").then((r) => (r.ok ? r.json() : null)),
      fetch("/portal-api/buckets").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([sData, fData, bData]) => {
        if (!activeFlag) return;
        if (sData?.docs?.length) {
          hydrateStudents(sData.docs);
          writeLocalRecord("klef-admin-students", sData.docs);
          setRecords(sData.docs);
        }
        if (fData?.docs?.length || bData?.docs?.length) {
          hydrateAcademicData({
            faculty: fData?.docs,
            buckets: bData?.docs,
          });
        }
        loadSummary();
      })
      .catch(() => {});
    return () => {
      activeFlag = false;
    };
  }, []);

  useEffect(() => {
    // Development-only demonstration administrator verification
    const role = readLocalRecord("klef-demo-role", "admin");
    const demoAdmin = {
      id: "admin-gbs",
      name: "G. Bhaanu Sai",
      email: "Bhaanugali@gmail.com",
      role: "admin",
      department: "Central Administration",
      phone: "+91 88973 37687",
    };
    setAdmin(demoAdmin);
  }, [navigate]);

  const load = async () => {
    if (!resource) return;
    setLoadingRecords(true);
    try {
      const localKey = `klef-admin-${resource}`;
      if (resource === "students") {
        const freshStudents = getAllStudents();
        writeLocalRecord(localKey, freshStudents);
        setRecords(freshStudents);
        return;
      }
      const localData = readLocalRecord(localKey, null);
      if (localData) {
        setRecords(localData);
      } else {
        let initial = [];
        if (resource === "faculty") {
          const { faculty: defaultFaculty, buckets: defaultBuckets, sectionFor } = require("../services/academicData");
          const allCourses = defaultBuckets.flatMap((b) => b.subjects);
          initial = defaultFaculty.flatMap((f, i) => {
            const subjectName = f.subjects[0] || "Core Course";
            const matchedCourse = allCourses.find((c) => c.name === subjectName);
            const courseCode = matchedCourse?.code || "TBA";
            return ["Cluster 1", "Cluster 2"].map((clusterLabel, cIdx) => ({
              id: `fac-${i + 1}-c${cIdx + 1}`,
              employeeId: f.id,
              facultyName: f.name,
              designation: f.designation,
              department: f.department,
              section: sectionFor(courseCode, f.id, f.components[0] || "L", clusterLabel),
              component: f.components,
              courseCode,
              courseName: subjectName,
              updatedAt: new Date().toISOString(),
            }));
          });
        } else if (resource === "buckets") {
          const { buckets: defaultBuckets } = require("../services/academicData");
          initial = defaultBuckets.map((b, i) => ({
            id: `bucket-${b.id}`,
            code: b.id,
            shortName: b.short,
            title: b.title,
            sortOrder: i + 1,
            active: true,
            updatedAt: new Date().toISOString(),
          }));
        } else if (resource === "courses") {
          const { buckets: defaultBuckets } = require("../services/academicData");
          initial = defaultBuckets.flatMap((b) =>
            b.subjects.map((s, idx) => ({
              id: `course-${b.id}-${idx}`,
              bucket: b.id,
              courseCode: s.code,
              name: s.name,
              credits: s.credits,
              lectureHours: s.ltps[0],
              tutorialHours: s.ltps[1],
              practicalHours: s.ltps[2],
              skillHours: s.ltps[3],
              components: s.components,
              description: s.description || "",
              prerequisite: s.prerequisite || "",
              active: true,
              updatedAt: new Date().toISOString(),
            })),
          );
        }
        writeLocalRecord(localKey, initial);
        setRecords(initial);
      }
    } finally {
      setLoadingRecords(false);
    }
  };

  const loadBuckets = async () => {
    try {
      const localBuckets = readLocalRecord("klef-admin-buckets", null);
      if (localBuckets) {
        setBuckets(localBuckets);
      } else {
        const { buckets: defaultBuckets } = require("../services/academicData");
        const initBuckets = defaultBuckets.map((b, i) => ({
          id: `bucket-${b.id}`,
          code: b.id,
          shortName: b.short,
          title: b.title,
          sortOrder: i + 1,
          active: true,
        }));
        setBuckets(initBuckets);
      }
    } catch {
      // fallback
    }
  };

  const loadSummary = async () => {
    try {
      const getFallback = (key, defaultArr) => {
        const local = readLocalRecord(`klef-admin-${key}`, null);
        return local || defaultArr;
      };

      const { faculty: defaultFaculty, buckets: defaultBuckets } = require("../services/academicData");

      setSummary({
        students: getFallback("students", getAllStudents()),
        faculty: getFallback("faculty", defaultFaculty),
        buckets: getFallback("buckets", defaultBuckets),
        courses: getFallback("courses", defaultBuckets.flatMap((b) => b.subjects)),
      });
    } catch {
      // fallback
    }
  };

  useEffect(() => {
    setStatus("");
    setQuery("");
    if (active === "Dashboard") {
      loadSummary();
    } else {
      load();
    }
    loadBuckets();
  }, [active]);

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
    setEditing("new");
  };

  const handleQuickCreate = (targetResourceKey) => {
    navigate(`/KLEF/3-2/Admin/G-Bhaanu-Sai/${targetResourceKey}.php`);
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
    setEditing(record);
  };

  const save = async () => {
    const formData = normalizeForm(form, fields[active]);
    const localKey = `klef-admin-${resource}`;
    let currentList = readLocalRecord(localKey, null) || records;

    if (editing === "new") {
      const newRec = { id: `local-${Date.now()}`, ...formData, updatedAt: new Date().toISOString() };
      currentList = [newRec, ...currentList];
    } else {
      const updatedRec = { ...editing, ...formData, updatedAt: new Date().toISOString() };
      currentList = currentList.map((r) => (r.id === editing.id ? updatedRec : r));

      // If updating a student record, synchronize immediately to the central student database
      if (resource === "students") {
        const studentId = updatedRec.username || updatedRec.studentId || updatedRec.id;
        updateStudentRecord(studentId, updatedRec);
      }
    }

    writeLocalRecord(localKey, currentList);
    setRecords(currentList);
    setEditing(null);
    setStatus("Record saved and synchronized to portal database.");
  };

  const remove = async (record) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    const localKey = `klef-admin-${resource}`;
    const updatedList = records.filter((r) => r.id !== record.id);

    // If deleting a student record, synchronize immediately to the central student database
    if (resource === "students") {
      const studentId = record.username || record.studentId || record.id;
      deleteStudentRecord(studentId);
    }

    writeLocalRecord(localKey, updatedList);
    setRecords(updatedList);
    setStatus("Record deleted and removed from portal database.");
  };

  const resetPassword = async (record) => {
    const targetDob = record.dateOfBirth || "2007-01-01";
    const studentId = record.username || record.studentId || record.id;
    try {
      const { updateStudentRecord } = require("../services/studentData");
      updateStudentRecord(studentId, { dateOfBirth: targetDob, passwordHash: null });
      updateStudentPasswordInSql(studentId, null);
      const pwMap = readLocalRecord("klef-student-passwords", {});
      if (pwMap && typeof pwMap === "object" && studentId in pwMap) {
        delete pwMap[studentId];
        writeLocalRecord("klef-student-passwords", pwMap);
      }
      writeLocalRecord(`klef-demo-dob-${studentId}`, targetDob);
      writeLocalRecord(`klef-admin-cred-${studentId}`, null);
      await fetch("/portal-api/auth", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, dateOfBirth: targetDob }),
      });
      setStatus(`Password for ${record.name} (${studentId}) successfully reset to Date of Birth (${targetDob}).`);
    } catch {
      setStatus(`Failed to reset password for ${record.name}.`);
    }
  };

  const logout = async () => {
    clearInMemoryStore();
    navigate("/");
  };

  if (!admin) return <main className="admin-loading">Verifying administrator access…</main>;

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

            <button type="button" className="signout-button" onClick={logout} title="Sign out" aria-label="Sign out">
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
                  navigate(`/KLEF/3-2/Admin/G-Bhaanu-Sai/${key}.php`);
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
              summary={summary}
              onNavigate={(key) => navigate(`/KLEF/3-2/Admin/G-Bhaanu-Sai/${key}.php`)}
              onQuickCreate={handleQuickCreate}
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
              onAdd={beginCreate}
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
              onAdd={beginCreate}
              onEdit={beginEdit}
              onDelete={remove}
            />
          )}

          {active === "Buckets" && (
            <BucketsPage
              records={records}
              filtered={filtered}
              query={query}
              setQuery={setQuery}
              loading={loadingRecords}
              status={status}
              onRefresh={load}
              onAdd={beginCreate}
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
              onAdd={beginCreate}
              onEdit={beginEdit}
              onDelete={remove}
            />
          )}

          {active === "Reset-Password" && (
            <AdminResetPasswordPage />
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
          buckets={buckets}
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
