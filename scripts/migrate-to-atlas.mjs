// One-off copy of the old Turso database into MongoDB Atlas.
//
//   node --env-file=.env scripts/migrate-to-atlas.mjs            dry run, writes nothing
//   node --env-file=.env scripts/migrate-to-atlas.mjs --write
//
// Only inserts what is missing, so it is safe to re-run and never overwrites
// anything already changed in Atlas. The old database is only read.
import { createClient } from '@libsql/client'
import { MongoClient } from 'mongodb'
import { hashLegacySha256, sha256 } from '../src/lib/passwords.js'
import { cleanRegistration, toCatalogue } from '../src/lib/records.js'

const write = process.argv.includes('--write')
const turso = createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN })
const rows = async (table) => (await turso.execute(`SELECT * FROM ${table}`)).rows
const json = (value, fallback) => JSON.parse(value || 'null') ?? fallback

const [students, faculty, buckets, admins, dobRows, kvRows] = await Promise.all(
  ['students', 'faculty', 'buckets', 'admins', 'dob_overrides', 'portal_kv'].map(rows),
)
const kv = Object.fromEntries(kvRows.map((r) => [r.key, json(r.value)]))
const dobOverrides = Object.fromEntries(dobRows.map((r) => [r.student_id, r.date_of_birth]))
const residency = { Dayscholar: 'Day Scholar', Hostler: 'Hosteler' } // the values the admin filter uses

// Same precedence the old login used: DOB reset, then custom password, then stored hash.
async function studentPassword(s, dateOfBirth) {
  if (dobOverrides[s.username]) return {}
  const plain = kv[`klef-admin-cred-${s.username}`]
  const custom = kv['klef-student-passwords']?.[s.username] || (plain && sha256(plain))
  if (custom) return { passwordHash: await hashLegacySha256(custom) }
  if (!s.password_hash || s.password_hash === sha256(dateOfBirth)) return {}
  return { passwordHash: await hashLegacySha256(s.password_hash) }
}

const out = { students: [], faculty: [], buckets: [], courses: [], admins: [], registrations: [] }

for (const s of students) {
  const dateOfBirth = dobOverrides[s.username] || s.date_of_birth
  out.students.push({
    _id: s.username,
    name: s.name,
    department: s.department,
    specialization: s.specialization,
    cluster: s.cluster,
    batch: s.batch,
    year: s.year,
    gender: s.gender,
    dateOfBirth,
    residencyStatus: residency[s.residency_status] || s.residency_status,
    parentName: s.parent_name,
    parentPhoneNumber: s.parent_phone,
    universityEmail: s.university_email,
    mobileNumber: s.mobile_number,
    counselor: json(s.counselor_json, {}),
    ...(await studentPassword(s, dateOfBirth)),
  })
}

const codeByName = {}
buckets.forEach((b, i) => {
  out.buckets.push({ _id: b.id, short: b.short, title: b.title, sortOrder: i + 1, active: true })
  json(b.subjects_json, []).forEach(({ code, ...course }, j) => {
    codeByName[course.name] = code
    out.courses.push({ _id: code, bucket: b.id, sortOrder: j + 1, active: true, ...course })
  })
})

for (const f of faculty) {
  const courses = json(f.subjects_json, []).map((name) => {
    if (!codeByName[name]) throw new Error(`Faculty ${f.id} teaches unknown course "${name}"`)
    return codeByName[name]
  })
  out.faculty.push({
    _id: f.id,
    name: f.name,
    designation: f.designation,
    department: f.department,
    section: f.section || '',
    components: json(f.components_json, []),
    courses,
  })
}

for (const a of admins) {
  out.admins.push({ _id: a.username, name: 'G. Bhaanu Sai', passwordHash: await hashLegacySha256(a.password_hash) })
}

const catalogue = toCatalogue(out)
const known = new Set(out.students.map((s) => s._id))
for (const s of students) {
  const snapshot = kv.klef_sql_table_session_snapshots?.[s.username]
  const raw = {
    selections: kv.klef_sql_table_subject_selections?.[s.username] || json(snapshot?.selections_json, {}),
    preferences: kv.klef_sql_table_faculty_preferences?.[s.username] || json(snapshot?.preferences_json, {}),
  }
  const clean = cleanRegistration(raw, catalogue)
  if (!Object.keys(clean.selections).length && !Object.keys(clean.preferences).length) continue
  out.registrations.push({ _id: s.username, ...clean, lastRoute: null, updatedAt: new Date(snapshot?.last_saved || Date.now()) })
}
const orphans = Object.keys(kv.klef_sql_table_session_snapshots || {}).filter((id) => !known.has(id))
if (orphans.length) console.warn(`Skipping saved sessions with no student record: ${orphans.length}`)
// Admin edits the old portal kept beside, not in, the real tables need a human decision.
for (const key of Object.keys(kv).filter((k) => /^klef-admin-(students|faculty|buckets|courses)$/.test(k))) {
  console.warn(`NOT migrated: unsynced admin edits in portal_kv "${key}". Review them by hand.`)
}

const mongo = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
try {
  const db = mongo.db(process.env.MONGODB_DB || 'academic_registration')
  for (const [name, docs] of Object.entries(out)) {
    let inserted = 0
    if (write && docs.length) {
      const result = await db.collection(name).bulkWrite(
        docs.map(({ _id, ...fields }) => ({
          updateOne: { filter: { _id }, update: { $setOnInsert: fields }, upsert: true },
        })),
      )
      inserted = result.upsertedCount
    }
    const present = await db.collection(name).countDocuments({ _id: { $in: docs.map((d) => d._id) } })
    console.log(`${name.padEnd(14)} source ${String(docs.length).padStart(4)}   inserted ${String(inserted).padStart(4)}   in Atlas ${present}`)
    if (write && present !== docs.length) throw new Error(`${name}: expected ${docs.length} documents, found ${present}`)
  }
  console.log(write ? 'Migration verified.' : 'Dry run. Add --write to copy.')
} finally {
  await mongo.close()
}
