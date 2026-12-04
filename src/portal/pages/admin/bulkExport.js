import { componentNames, sectionBase, sectionFor } from "../../services/academicData.js";
import { request } from "../../services/request.js";
import { fields, readValue } from "./adminConfig.js";

// [key, title, description, lists to load]
export const bulkExports = [
  ["registrations", "Registration Summary", "One row per student: chosen courses, credits, what is pending", ["students", "buckets", "courses", "registrations"]],
  ["preferences", "Faculty Preferences", "One row per student, course and component: three ranked choices", ["students", "buckets", "courses", "faculty", "registrations"]],
  ["students", "Students", "All student details", ["students"]],
  ["faculty", "Faculty", "All faculty allocations", ["faculty"]],
  ["courses", "Courses", "Full course catalogue", ["courses"]],
  ["buckets", "Buckets", "All course buckets", ["buckets"]],
];

const formFields = { students: fields.Students, faculty: fields.Faculty, courses: fields.Courses, buckets: fields.Buckets };

/** Form label without its hint; the import matches columns by the same name. */
export const columnName = ([, label]) => label.replace(/ \((?![LTPS]\))[^)]*\)/, "");

/** Header row plus data rows for one export. */
export function exportRows(key, data) {
  if (formFields[key]) {
    const columns = formFields[key];
    return [
      columns.map(columnName),
      ...data[key].map((record) => columns.map(([path]) => readValue(record, path))),
    ];
  }

  const registrations = new Map(data.registrations.map((r) => [r._id, r]));
  const courses = new Map(data.courses.map((c) => [c.courseCode, c]));
  // A hidden bucket still matters if someone chose from it before it was hidden.
  const buckets = data.buckets.filter((b) => b.active || data.registrations.some((r) => r.selections?.[b.code]));
  const student = (s) => [s.username, s.name, s.cluster, s.specialization];
  const studentHeader = ["Student ID", "Student Name", "Cluster", "Specialization"];

  if (key === "registrations") {
    return [
      [...studentHeader, "Status", "Buckets Pending", "Credits", ...buckets.map((b) => `${b.code} ${b.shortName}`), "Counselor", "Mobile Number"],
      ...data.students.map((s) => {
        // A course that has since been removed counts as pending: the student must choose again.
        const chosen = buckets
          .map((b) => registrations.get(s.username)?.selections?.[b.code])
          .map((code) => (code === "NONE" || courses.has(code) ? code : ""));
        const pending = chosen.filter((code) => !code).length;
        return [
          ...student(s),
          pending === buckets.length ? "Not started" : pending ? "In progress" : "All courses chosen",
          pending,
          chosen.reduce((sum, code) => sum + (courses.get(code)?.credits || 0), 0),
          ...chosen.map((code) => (courses.has(code) ? `${code} ${courses.get(code).name}` : code)),
          s.counselor?.name,
          s.mobileNumber,
        ];
      }),
    ];
  }

  const lecturers = new Map(data.faculty.map((f) => [f.employeeId, f]));
  return [
    [...studentHeader, "Bucket", "Course Code", "Course Name", "Component", "1st Preference", "2nd Preference", "3rd Preference"],
    ...data.students.flatMap((s) => {
      const { selections = {}, preferences = {} } = registrations.get(s.username) || {};
      return buckets.flatMap((b) => {
        const course = courses.get(selections[b.code]);
        if (!course) return [];
        const ranked = preferences[`${course.courseCode}-L`] || [];
        return course.components.map((component) => [
          ...student(s), b.code, course.courseCode, course.name, componentNames[component],
          ...[0, 1, 2].map((i) => {
            const id = ranked[i];
            if (!id) return "";
            const section = sectionFor(course.courseCode, id, "L", s.cluster, data.faculty);
            if (component === "L") return `${lecturers.get(id)?.facultyName || "Removed"} (${id}) ${section}`;
            // Sub-sections under this lecturer, best first: "51B > 51A > 51C".
            return [1, 2, 3]
              .map((r) => preferences[`${course.courseCode}-${component}-L${i + 1}-R${r}`])
              .filter(Boolean)
              .map((letter) => sectionBase(section) + letter)
              .join(" > ");
          }),
        ]);
      });
    }),
  ];
}

export function toCsv(rows) {
  const cell = (value) => {
    let text = Array.isArray(value) ? value.join(", ") : typeof value === "boolean" ? (value ? "Yes" : "No") : String(value ?? "");
    // Stop Excel running text as a formula; phone numbers such as +91 98765 43210 are left alone.
    if (/^[=@\t\r]|^[+-](?![\d\s-]*$)/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  return `﻿${rows.map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`; // the mark makes Excel read UTF-8
}

/** Loads the latest data and downloads it. Returns the number of rows. */
export async function downloadExport(key) {
  const lists = bulkExports.find(([k]) => k === key)[3];
  const loaded = await Promise.all(lists.map((list) => request(list)));
  const rows = exportRows(key, Object.fromEntries(lists.map((list, i) => [list, loaded[i].docs])));
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv" }));
  link.download = `CSE2-${key}-${new Date().toLocaleDateString("en-CA")}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  return rows.length - 1;
}
