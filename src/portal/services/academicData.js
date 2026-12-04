// Academic data (faculty, buckets, courses) is stored in MongoDB and hydrated after authentication.
export const componentNames = {
  L: "Lecture (L)",
  T: "Tutorial (T)",
  P: "Practical (P)",
  S: "Skill (S)",
};

export let buckets = [];
export let faculty = [];

export function hydrateAcademicData({ buckets: nextBuckets, faculty: nextFaculty } = {}) {
  if (Array.isArray(nextBuckets)) buckets = nextBuckets;
  if (Array.isArray(nextFaculty)) faculty = nextFaculty;
}

// "S - 51" -> "51"; sub-sections are shown as 51A, 51B, 51C.
export function sectionBase(section) {
  return String(section).replace(/\D/g, "");
}

export function sectionFor(courseCode, employeeId, component = "L", cluster = "Cluster 2", lecturers = faculty) {
  const num = Number(String(employeeId || "").replace(/\D/g, "")) || 1;
  const isCluster1 = String(cluster).includes("1");
  // A section set by the admin wins for the cluster it belongs to (S1-S50 / S51-S100).
  const assigned = Number(String(lecturers.find((f) => f.id === employeeId)?.section || "").replace(/\D/g, ""));
  if (assigned && assigned <= 50 === isCluster1) return `S - ${String(assigned).padStart(2, "0")}`;
  const secNum = isCluster1 ? ((num % 20) + 1) : ((num % 10) + 51);
  return `S - ${String(secNum).padStart(2, "0")}`;
}
