export const adminNavigation = [
  ["Dashboard", "Dashboard"],
  ["Students", "Students List"],
  ["Faculty", "Faculty List"],
  ["Buckets", "Course Buckets"],
  ["Courses", "Course Catalog"],
  ["Reset-Password", "Reset Password"],
  ["Admins", "Admin Accounts"],
  ["My-Profile", "My Profile"],
];

export const resources = {
  Students: "students",
  Faculty: "faculty",
  Buckets: "buckets",
  Courses: "courses",
  Admins: "admins",
};

export const singularLabels = {
  Students: "student profile",
  Faculty: "faculty member",
  Buckets: "course bucket",
  Courses: "course",
  Admins: "admin account",
};

export const fields = {
  Admins: [
    ["name", "Name", "text", true],
    ["username", "Admin ID (10 digits, such as a mobile number)", "text", true],
    ["email", "Email", "email"],
  ],
  Students: [
    ["name", "Student Name", "text", true],
    ["username", "Student ID (10 digits)", "text", true],
    ["dateOfBirth", "Date of Birth", "date", true],
    ["universityEmail", "University Email (Auto-generated)", "email", false, true],
    ["mobileNumber", "Mobile Number", "tel"],
    ["gender", "Gender", "select", false, false, ["Male", "Female", "Other", "Prefer not to say"]],
    ["specialization", "Specialization", "text"],
    ["residencyStatus", "Status (Hosteler / Day Scholar)", "select", false, false, ["Hosteler", "Day Scholar"]],
    ["parentName", "Parent Name", "text"],
    ["parentPhoneNumber", "Parent Phone Number", "tel"],
    ["cluster", "Cluster Allocation", "select", false, false, ["Cluster 1", "Cluster 2"]],
    ["counselor.name", "Counselor Name", "text"],
    ["counselor.employeeId", "Counselor EMP ID", "text"],
    ["counselor.designation", "Counselor Designation", "text"],
    ["counselor.mobileNumber", "Counselor Mobile Number", "tel"],
    ["counselor.email", "Counselor Email Address", "email"],
  ],
  Faculty: [
    ["employeeId", "EMP ID", "text", true],
    ["facultyName", "Faculty Name", "text", true],
    ["section", "Section (e.g., S - 1)", "text", true],
    ["component", "Component", "multiselect", true, false, ["L", "T", "P", "S"]],
    ["courseCode", "Course Codes (comma separated)", "text", true],
  ],
  Buckets: [
    ["code", "Bucket Code (e.g. C0, C1)", "text", true],
    ["shortName", "Short Name (e.g. SDC, PCC-1)", "text", true],
    ["title", "Bucket Title", "text", true],
    ["sortOrder", "Display Order", "number", true],
    ["active", "Available to Students", "checkbox"],
  ],
  Courses: [
    ["bucket", "Course Bucket", "bucket", true],
    ["courseCode", "Course Code", "text", true],
    ["name", "Course Name", "text", true],
    ["credits", "Credits", "number", true],
    ["lectureHours", "Lecture Hours (L)", "number"],
    ["tutorialHours", "Tutorial Hours (T)", "number"],
    ["practicalHours", "Practical Hours (P)", "number"],
    ["skillHours", "Skill Hours (S)", "number"],
    ["components", "Components", "multiselect", true, false, ["L", "T", "P", "S"]],
    ["active", "Active in Course Catalog", "checkbox"],
  ],
};

export function readValue(record, path) {
  if (!record || !path) return "";
  return path.split(".").reduce((value, key) => value?.[key], record) ?? "";
}

export function setValueByPath(target, path, val) {
  if (!target || !path) return;
  const parts = path.split(".");
  let cur = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (!cur[p] || typeof cur[p] !== "object") {
      cur[p] = {};
    }
    cur = cur[p];
  }
  cur[parts[parts.length - 1]] = val;
}

export function normalizeForm(source, fieldDefs) {
  const value = {};
  const defs = Array.isArray(fieldDefs) ? fieldDefs : (fields[fieldDefs] || []);
  for (const [key] of defs) {
    const rawVal = source[key] !== undefined ? source[key] : readValue(source, key);
    if (key.includes(".")) {
      setValueByPath(value, key, rawVal);
    } else {
      value[key] = rawVal;
    }
  }
  return value;
}
