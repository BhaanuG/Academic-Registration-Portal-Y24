import { useEffect, useState } from "react";
import { initialSelections } from "../services/academicData";
import {
  loadStudentSelections,
  saveStudentSelections,
} from "../services/subjectService";

export function useSubjects(studentId) {
  const [selections, setSelections] = useState(() => {
    const fromSql = loadStudentSelections(studentId);
    return fromSql && Object.keys(fromSql).length > 0 ? fromSql : initialSelections;
  });

  useEffect(() => {
    const fromSql = loadStudentSelections(studentId);
    setSelections(fromSql && Object.keys(fromSql).length > 0 ? fromSql : initialSelections);
  }, [studentId]);

  useEffect(() => {
    if (studentId) {
      saveStudentSelections(studentId, selections);
    }
  }, [selections, studentId]);

  return { selections, setSelections };
}
