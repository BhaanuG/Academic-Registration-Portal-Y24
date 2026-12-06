export const HOME = "/3-2/GBS.php";

export const pageSegments = {
  overview: "Academic-Overview.php",
  cluster: "Cluster-Selection.php",
  subjects: "Subject-Selection.php",
  preferences: "Faculty-Preferences.php",
  directory: "Faculty-Directory.php",
  "my-preference": "My-Preference.php",
  profile: "My-Profile.php",
};

export const segmentPages = Object.fromEntries(
  Object.entries(pageSegments).map(([page, segment]) => [segment, page]),
);

export function toTitleCase(str) {
  if (!str) return "";
  return str
    .toLowerCase()
    .split(/[\s-]+/)
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : ""))
    .join("-");
}

export function portalPath(studentId, studentName, page) {
  const formattedName = toTitleCase(studentName || "Student");
  return `/3-2/${encodeURIComponent(studentId)}/${encodeURIComponent(formattedName)}/Student/${pageSegments[page]}`;
}

export function slugifySegment(str) {
  return String(str || "item")
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "item";
}

export function subjectBucketPath(studentId, studentName, bucketId, bucketName) {
  const formattedName = toTitleCase(studentName || "Student");
  return `/3-2/${encodeURIComponent(studentId)}/${encodeURIComponent(formattedName)}/Student/Subject-Selection/${encodeURIComponent(bucketId)}/${encodeURIComponent(slugifySegment(bucketName))}.php`;
}

export function facultyPreferencePath(studentId, studentName, bucketId, bucketName, courseName, courseCode) {
  const formattedName = toTitleCase(studentName || "Student");
  return `/3-2/${encodeURIComponent(studentId)}/${encodeURIComponent(formattedName)}/Student/Faculty-Preferences/${encodeURIComponent(bucketId)}/${encodeURIComponent(slugifySegment(bucketName))}/${encodeURIComponent(slugifySegment(courseName))}/${encodeURIComponent(courseCode)}.php`;
}

