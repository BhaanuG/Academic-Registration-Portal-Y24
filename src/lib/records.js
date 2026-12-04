// Translation between the admin forms and the stored documents, and all
// validation of what clients send. Pure functions: no database, no framework.

export class InvalidRecord extends Error {}

const COMPONENTS = ['L', 'T', 'P', 'S']
const text = (value, max = 200) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

function required(value, label) {
  const clean = text(value)
  if (!clean) throw new InvalidRecord(`${label} is required.`)
  return clean
}

function id(value, label, pattern = /^[A-Za-z0-9-]{1,20}$/, rule = 'may only have letters, numbers and hyphens (20 at most)') {
  const clean = required(value, label)
  if (!pattern.test(clean)) throw new InvalidRecord(`${label} "${clean.slice(0, 40)}" ${rule}.`)
  return clean
}

function number(value, label, max) {
  const n = Number(value ?? 0)
  if (!Number.isFinite(n) || n < 0 || n > max) throw new InvalidRecord(`${label} must be between 0 and ${max}.`)
  return n
}

function components(value) {
  const list = COMPONENTS.filter((c) => Array.isArray(value) && value.includes(c))
  if (!list.length) throw new InvalidRecord('Select at least one component (L, T, P or S).')
  return list
}

function dateOfBirth(value) {
  const clean = text(value)
  const date = new Date(`${clean}T00:00:00Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== clean) {
    throw new InvalidRecord('Date of birth must be a valid YYYY-MM-DD date.')
  }
  return clean
}

/** Admin form -> stored document. Only listed fields can ever be written. */
export const parse = {
  students: (body) => {
    const _id = id(body.username, 'Student ID', /^\d{10}$/, 'must be exactly 10 digits')
    if (!['Cluster 1', 'Cluster 2'].includes(body.cluster)) throw new InvalidRecord('Cluster must be Cluster 1 or Cluster 2.')
    return {
      _id,
      name: required(body.name, 'Student name'),
      dateOfBirth: dateOfBirth(body.dateOfBirth),
      universityEmail: `${_id}@kluniversity.in`,
      mobileNumber: text(body.mobileNumber),
      gender: text(body.gender),
      specialization: text(body.specialization),
      residencyStatus: text(body.residencyStatus),
      parentName: text(body.parentName),
      parentPhoneNumber: text(body.parentPhoneNumber),
      cluster: body.cluster,
      counselor: Object.fromEntries(
        ['name', 'employeeId', 'designation', 'mobileNumber', 'email'].map((k) => [k, text(body.counselor?.[k])]),
      ),
    }
  },
  admins: (body) => ({
    _id: id(body.username, 'Admin ID', /^\d{10}$/, 'must be exactly 10 digits'),
    name: required(body.name, 'Name'),
    email: text(body.email),
  }),
  // Takes one or more comma-separated course codes; names come from the catalogue.
  faculty: (body) => ({
    _id: id(body.employeeId, 'EMP ID'),
    name: required(body.facultyName, 'Faculty name'),
    section: text(body.section),
    components: components(body.component),
    courses: [...new Set(required(body.courseCode, 'Course code').split(',').map((c) => c.trim()).filter(Boolean))],
  }),
  buckets: (body) => ({
    _id: id(body.code, 'Bucket code'),
    short: required(body.shortName, 'Short name'),
    title: required(body.title, 'Bucket title'),
    sortOrder: number(body.sortOrder, 'Display order', 1000),
    active: body.active !== false,
  }),
  courses: (body) => ({
    _id: id(body.courseCode, 'Course code'),
    bucket: id(body.bucket, 'Course bucket'),
    name: required(body.name, 'Course name'),
    credits: number(body.credits, 'Credits', 30),
    ltps: [
      number(body.lectureHours, 'Lecture hours', 40),
      number(body.tutorialHours, 'Tutorial hours', 40),
      number(body.practicalHours, 'Practical hours', 40),
      number(body.skillHours, 'Skill hours', 40),
    ],
    components: components(body.components),
    active: body.active !== false,
  }),
}

/** Stored document -> the row shape the admin screens use. Never includes password fields. */
export const toAdminRow = {
  students: ({ _id, passwordHash, passwordCipher, ...s }) => ({
    ...s,
    id: _id,
    username: _id,
  }),
  admins: (a) => ({ id: a._id, username: a._id, name: a.name, email: a.email, lastActiveAt: a.lastActiveAt, updatedAt: a.updatedAt }),
  faculty: (f, courseNames = {}) => ({
    id: f._id,
    employeeId: f._id,
    facultyName: f.name,
    designation: f.designation,
    department: f.department,
    section: f.section,
    component: f.components,
    courseCode: f.courses.join(', '),
    courseName: f.courses.map((c) => courseNames[c] || c).join(', '),
    updatedAt: f.updatedAt,
  }),
  buckets: (b) => ({
    id: b._id,
    code: b._id,
    shortName: b.short,
    title: b.title,
    sortOrder: b.sortOrder,
    active: b.active !== false,
    updatedAt: b.updatedAt,
  }),
  courses: (c) => ({
    id: c._id,
    courseCode: c._id,
    bucket: c.bucket,
    name: c.name,
    credits: c.credits,
    lectureHours: c.ltps[0],
    tutorialHours: c.ltps[1],
    practicalHours: c.ltps[2],
    skillHours: c.ltps[3],
    components: c.components,
    description: c.description,
    prerequisite: c.prerequisite,
    active: c.active !== false,
    updatedAt: c.updatedAt,
  }),
}

/** The catalogue as the student pages consume it; `withHidden` adds and marks what the admin switched off. */
export function toCatalogue({ buckets, courses, faculty }, { withHidden = false } = {}) {
  const names = Object.fromEntries(courses.map((c) => [c._id, c.name]))
  return {
    buckets: buckets
      .filter((b) => withHidden || b.active !== false)
      .map((b) => ({
        id: b._id,
        short: b.short,
        title: b.title,
        subjects: courses
          .filter((c) => c.bucket === b._id && (withHidden || c.active !== false))
          .map(({ _id, bucket, sortOrder, active, updatedAt, ...c }) => ({
            code: _id,
            ...c,
            ...(withHidden && { hidden: b.active === false || active === false }),
          })),
      }))
      .filter((b) => b.subjects.length),
    faculty: faculty.map(({ _id, courses: codes, updatedAt, ...f }) => ({
      id: _id,
      ...f,
      subjects: codes.map((c) => names[c]).filter(Boolean),
    })),
  }
}

/**
 * Keeps only entries that refer to the catalogue. Unknown entries are dropped
 * rather than rejected, so removing a course or lecturer mid-registration never
 * blocks a student from saving the rest. A hidden course cannot be newly chosen,
 * but a choice already in `saved` survives until the admin shows it again.
 */
export function cleanRegistration(body, { buckets, faculty }, saved = {}) {
  const selections = {}
  const preferences = {}
  const lecturers = new Set(faculty.filter((f) => f.components.includes('L')).map((f) => f.id))
  for (const bucket of buckets) {
    const choice = body?.selections?.[bucket.id]
    const subject = bucket.subjects.find((s) => s.code === choice)
    if (choice === 'NONE' || (subject && (!subject.hidden || saved.selections?.[bucket.id] === choice))) {
      selections[bucket.id] = choice
    }

    for (const subject of bucket.subjects) {
      const key = `${subject.code}-L`
      if (!Array.isArray(body?.preferences?.[key])) continue
      const source = subject.hidden ? saved.preferences || {} : body.preferences
      const given = Array.isArray(source[key]) ? source[key] : []
      const ranks = [0, 1, 2].map((i) => (lecturers.has(given[i]) && given.indexOf(given[i]) === i ? given[i] : ''))
      if (!ranks.some(Boolean)) continue
      preferences[key] = ranks
      for (const component of subject.components.filter((c) => c !== 'L')) {
        ranks.forEach((lecturer, i) => {
          const used = new Set()
          for (const r of [1, 2, 3]) {
            const subKey = `${subject.code}-${component}-L${i + 1}-R${r}`
            const letter = source[subKey]
            if (!lecturer || !['A', 'B', 'C'].includes(letter) || used.has(letter)) continue
            used.add(letter)
            preferences[subKey] = letter
          }
        })
      }
    }
  }
  return { selections, preferences }
}
