import { useEffect, useMemo, useState } from "react";
import { faculty as defaultFaculty, getFacultyAlphabetically } from "../services/facultyService";
import { readLocalRecord, subscribeToStore } from "../services/api";

function getLiveFacultyList() {
  const adminFaculty = readLocalRecord("klef-admin-faculty", null);
  if (!Array.isArray(adminFaculty) || adminFaculty.length === 0) {
    return defaultFaculty;
  }
  return adminFaculty.map((f) => ({
    id: f.employeeId || f.id,
    name: f.facultyName || f.name,
    designation: f.designation || "Assistant Professor",
    department: f.department || "CSE-2",
    components: Array.isArray(f.component) ? f.component : f.components || ["L"],
    subjects: f.subjects || (f.courseName ? [f.courseName] : ["Core Course"]),
  }));
}

export function useFaculty(direction = "asc") {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    return subscribeToStore((key) => {
      if (key === "klef-admin-faculty") {
        setVersion((v) => v + 1);
      }
    });
  }, []);

  return useMemo(() => {
    const liveList = getLiveFacultyList();
    return getFacultyAlphabetically(liveList, direction);
  }, [direction, version]);
}
