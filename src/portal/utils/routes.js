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
  return `/KLEF/3-2/${encodeURIComponent(studentId)}/${encodeURIComponent(formattedName)}/${pageSegments[page]}`;
}

