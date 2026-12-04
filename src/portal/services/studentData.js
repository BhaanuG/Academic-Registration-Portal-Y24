// The signed-in student's own record, loaded after sign-in.
let student = null;

export function hydrateStudent(record) {
  student = record || null;
}

export function findStudentById(studentId) {
  return student && student.username === studentId ? student : null;
}
