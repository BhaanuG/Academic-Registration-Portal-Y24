// One-off copy of the old Turso database into MongoDB Atlas.
//
//   node --env-file=.env scripts/migrate-to-atlas.mjs            dry run, writes nothing
//   node --env-file=.env scripts/migrate-to-atlas.mjs --write
//
// Never overwrites anything in Atlas, and only reads the old database. Refuses to run
// twice, because that would bring back records deleted since; if a run was interrupted
// halfway, finish it with --write --resume.
//
// Old passwords are NOT copied: anyone could have set or known them. Every new account
// gets a first password (students: their mobile number, admins: random), written to one-time-passwords-<time>.csv (readable only
// by you, ignored by git). Send each person their own, then delete the file.
// An admin who later loses their password: see reset-admin.mjs.
import { writeFileSync } from 'node:fs'
import { createClient } from '@libsql/client'
import { MongoClient } from 'mongodb'
import { issueOneTimePassword } from '../src/lib/passwords.js'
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

const out = { students: [], faculty: [], buckets: [], courses: [], admins: [], registrations: [] }

for (const s of students) {
  out.students.push({
    _id: s.username,
    name: s.name,
    department: s.department,
    specialization: s.specialization,
    cluster: s.cluster,
    batch: s.batch,
    year: s.year,
    gender: s.gender,
    dateOfBirth: dobOverrides[s.username] || s.date_of_birth,
    residencyStatus: residency[s.residency_status] || s.residency_status,
    parentName: s.parent_name,
    parentPhoneNumber: s.parent_phone,
    universityEmail: s.university_email,
    mobileNumber: s.mobile_number,
    counselor: json(s.counselor_json, {}),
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
  out.admins.push({ _id: a.username, name: 'G. Bhaanu Sai' })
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

  if (write && !process.argv.includes('--resume') && (await db.collection('students').findOne())) {
    throw new Error('Atlas already has students, so this has been run before. Use --resume only to finish an interrupted run.')
  }

  const issued = []
  for (const name of write ? ['admins', 'students'] : []) {
    const existing = new Set(await db.collection(name).distinct('_id'))
    await Promise.all(
      out[name]
        .filter((account) => !existing.has(account._id))
        .map(async (account) => {
          const { password, fields } = await issueOneTimePassword(account.mobileNumber)
          Object.assign(account, fields)
          issued.push([name === 'admins' ? 'admin' : 'student', account._id, account.name, account.universityEmail || '', password])
        }),
    )
  }
  if (issued.length) {
    // Before the insert: a password that was stored but never written down is useless.
    const file = `one-time-passwords-${Date.now()}.csv`
    const csv = [['role', 'id', 'name', 'email', 'one_time_password'], ...issued.sort()]
      .map((row) => row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(','))
      .join('\n')
    writeFileSync(file, `${csv}\n`, { mode: 0o600, flag: 'wx' })
    console.log(`${issued.length} one-time passwords written to ${file}`)
  }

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
