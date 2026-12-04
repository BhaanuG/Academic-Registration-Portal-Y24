// End-to-end API test. Starts the production build against a throwaway database
// with invented data, and drops that database afterwards.
//
//   npm run build && MONGODB_URI=mongodb://127.0.0.1:27017 npm test
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { after, before, test } from 'node:test'
import { MongoClient } from 'mongodb'
import { hashPassword } from '../src/lib/passwords.js'
import { bulkExports, exportRows, toCsv } from '../src/portal/pages/admin/bulkExport.js'
import { parseCsv, toRecords } from '../src/portal/pages/admin/bulkImport.js'

const uri = process.env.MONGODB_URI
if (!uri) throw new Error('Set MONGODB_URI to a MongoDB server the test may create a temporary database on.')
const dbName = `portal_e2e_${process.pid}_${Date.now()}`
const port = 3199
const base = `http://localhost:${port}/portal-api/`
const [ADMIN, A, B, C, NO_HASH] = ['9000000001', '2400000001', '2400000002', '2400000003', '2400000004']

const mongo = new MongoClient(uri)
const db = mongo.db(dbName)
let server

/** A browser: keeps its own session cookie. */
function client() {
  let cookie = ''
  return async (method, path, body) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', cookie },
      body: body && JSON.stringify(body),
    })
    const set = res.headers.get('set-cookie')
    if (set) cookie = set.split(';')[0]
    return { status: res.status, ...(await res.json()) }
  }
}
async function signIn(username, password) {
  const api = client()
  assert.equal((await api('POST', 'auth', { username, password })).status, 200)
  return api
}

let page = 0
/** Opens the portal in a fresh tab: returns a function that saves the way that tab would. */
async function openTab(api) {
  const { user, registration } = await api('GET', 'auth')
  const writer = `tab-${++page}`
  let seq = 0
  return (data, override) =>
    api('PUT', 'registration', { studentId: user.username, selections: {}, preferences: {}, writer, seq: ++seq, base: registration.version, ...data, ...override })
}

before(async () => {
  const student = async (_id, password) => ({
    _id, name: `Student ${_id}`, dateOfBirth: '2006-01-02', cluster: 'Cluster 1', counselor: {}, passwordHash: await hashPassword(password),
  })
  await db.collection('admins').insertOne({ _id: ADMIN, name: 'Admin', passwordHash: await hashPassword('admin-pass') })
  await db.collection('students').insertMany([
    await student(A, 'pass-of-a'),
    await student(B, 'pass-of-b'),
    await student(C, 'custom-pass'),
    { ...(await student(NO_HASH, 'x')), passwordHash: undefined },
  ])
  await db.collection('buckets').insertMany([
    { _id: 'C0', short: 'SDC', title: 'Skill', sortOrder: 1, active: true },
    { _id: 'C1', short: 'PCC', title: 'Core', sortOrder: 2, active: true },
  ])
  const course = (_id, bucket, components) => ({ _id, bucket, name: `Course ${_id}`, credits: 2, ltps: [1, 0, 0, 2], components, active: true, sortOrder: 1 })
  await db.collection('courses').insertMany([course('X1', 'C0', ['L', 'S']), course('X2', 'C0', ['L']), course('Y1', 'C1', ['L'])])
  await db.collection('faculty').insertMany(
    ['F1', 'F2', 'F3'].map((_id) => ({ _id, name: `Dr ${_id}`, section: '', components: ['L'], courses: ['X1'] })),
  )
  server = spawn('node_modules/.bin/next', ['start', '-p', String(port)], {
    env: { ...process.env, MONGODB_URI: uri, MONGODB_DB: dbName, SESSION_SECRET: 'e2e-secret-e2e-secret-e2e-secret-e2e' },
    stdio: ['ignore', 'ignore', 'inherit'],
  })
  for (let i = 0; i < 60; i++) {
    if (await fetch(base + 'auth').then((r) => r.ok, () => false)) return
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error('Server did not start')
})

after(async () => {
  server?.kill()
  await db.dropDatabase()
  await mongo.close()
})

test('anonymous visitors get nothing', async () => {
  const api = client()
  assert.equal((await api('GET', 'auth')).user, null)
  for (const r of ['students', 'faculty', 'buckets', 'courses', 'registrations']) assert.equal((await api('GET', r)).status, 401)
  assert.equal((await api('PUT', 'registration', { studentId: A })).status, 401)
  assert.equal((await api('PATCH', 'auth', { studentId: A, dateOfBirth: '2000-01-01' })).status, 401)
})

test('bad credentials, operator injection and forged cookies are refused', async () => {
  const api = client()
  assert.equal((await api('POST', 'auth', { username: A, password: '2006-01-02' })).status, 401) // date of birth
  assert.equal((await api('POST', 'auth', { username: NO_HASH, password: '2006-01-02' })).status, 401)
  assert.equal((await api('POST', 'auth', { username: '2499999999', password: '1999-01-01' })).status, 401)
  assert.equal((await api('POST', 'auth', { username: { $ne: null }, password: { $ne: null } })).status, 400)
  const claims = Buffer.from(JSON.stringify({ role: 'admin', username: ADMIN, iat: Date.now() })).toString('base64url')
  const res = await fetch(base + 'students', { headers: { cookie: `klef_portal_session=${claims}.AAAA` } })
  assert.equal(res.status, 401)
})

test('concurrent students never overwrite each other', async () => {
  const [a, b] = await Promise.all([signIn(A, 'pass-of-a'), signIn(B, 'pass-of-b')])
  await Promise.all([
    (await openTab(a))({ selections: { C0: 'X1' } }),
    (await openTab(b))({ selections: { C0: 'X2' } }),
  ])
  const [meA, meB] = await Promise.all([a('GET', 'auth'), b('GET', 'auth')])
  assert.deepEqual([meA.user.username, meA.registration.selections], [A, { C0: 'X1' }])
  assert.deepEqual([meB.user.username, meB.registration.selections], [B, { C0: 'X2' }])
  assert.equal((await b('PUT', 'registration', { studentId: A, selections: {} })).status, 403)
})

test('a registration keeps only valid choices', async () => {
  const a = await signIn(A, 'pass-of-a')
  const { registration } = await (await openTab(a))({
    selections: { C0: 'X1', C1: 'X1', ZZ: 'X1' },
    preferences: {
      'X1-L': ['F1', 'F1', 'F2'],
      'X1-S-L1-R1': 'A',
      'X1-S-L1-R2': 'A',
      'X1-S-L2-R1': 'B',
      'X1-S-L3-R1': 'Z',
      junk: 'x',
    },
    lastRoute: 'https://evil.example/',
  })
  assert.deepEqual(registration, {
    selections: { C0: 'X1' },
    preferences: { 'X1-L': ['F1', '', 'F2'], 'X1-S-L1-R1': 'A' },
    lastRoute: null,
  })
  const { version, ...stored } = (await a('GET', 'auth')).registration
  assert.deepEqual(stored, registration)
})

test('a stale tab cannot overwrite newer choices', async () => {
  const [phone, laptop] = [await signIn(B, 'pass-of-b'), await signIn(B, 'pass-of-b')]
  const [savePhone, saveLaptop] = [await openTab(phone), await openTab(laptop)]
  const stored = async () => (await laptop('GET', 'auth')).registration.selections
  assert.equal((await saveLaptop({ selections: { C0: 'X1' } })).status, 200)
  assert.equal((await saveLaptop({ selections: { C0: 'X1', C1: 'Y1' } })).status, 200)
  assert.equal((await savePhone({ selections: { C0: 'X2' } })).status, 409)
  // The laptop's own saves arriving late, or twice, never undo its newest one.
  assert.equal((await saveLaptop({ selections: {} }, { seq: 1 })).status, 409)
  assert.equal((await saveLaptop({ selections: { C0: 'X1', C1: 'Y1' } }, { seq: 2 })).status, 200)
  assert.deepEqual(await stored(), { C0: 'X1', C1: 'Y1' })
  // After a reload the phone can continue.
  assert.equal((await (await openTab(phone))({ selections: { C0: 'X2' } })).status, 200)
  assert.deepEqual(await stored(), { C0: 'X2' })
  // Only moving between pages does not make other open pages out of date.
  const [tab1, tab2] = [await openTab(phone), await openTab(phone)]
  assert.equal((await tab1({ selections: { C0: 'X2' }, lastRoute: `/3-2/${B}/x/My-Profile.php` })).status, 200)
  assert.equal((await phone('GET', 'auth')).registration.lastRoute, `/3-2/${B}/x/My-Profile.php`)
  assert.equal((await tab2({ selections: { C0: 'X1' } })).status, 200)
  // Version fields cannot smuggle in query operators.
  assert.equal((await savePhone({}, { base: { writer: { $ne: 1 }, seq: 1 } })).status, 400)
  assert.equal((await savePhone({}, { writer: { $ne: 1 } })).status, 400)
  assert.equal((await savePhone({}, { base: { writer: null, seq: { $gt: 0 } } })).status, 400)
})

test('hiding a course keeps existing choices but allows no new ones', async () => {
  const [a, b] = [await signIn(A, 'pass-of-a'), await signIn(B, 'pass-of-b')]
  const choice = { selections: { C0: 'X1' }, preferences: { 'X1-L': ['F2', '', ''], 'X1-S-L1-R1': 'C' } }
  await (await openTab(a))(choice)
  await (await openTab(b))({ selections: { C0: 'X2' } })
  const hide = (active) => db.collection('courses').updateOne({ _id: 'X1' }, { $set: { active } })
  await hide(false)
  const kept = (await (await openTab(a))({ ...choice, lastRoute: `/3-2/${A}/x/My-Profile.php` })).registration
  assert.deepEqual([kept.selections, kept.preferences], [choice.selections, choice.preferences])
  assert.deepEqual((await (await openTab(b))(choice)).registration.selections, {})
  await hide(true)
})

test('students cannot reach admin data and never receive hashes', async () => {
  const c = await signIn(C, 'custom-pass')
  assert.equal((await c('GET', 'students')).status, 403)
  assert.equal((await c('POST', 'courses', {})).status, 403)
  assert.equal((await c('DELETE', `students?id=${A}`)).status, 403)
  assert.equal((await c('PATCH', 'auth', { studentId: A, dateOfBirth: '2000-01-01' })).status, 403)
  const me = await c('GET', 'auth')
  assert.equal(me.student.username, C)
  assert.ok(!JSON.stringify(me).includes('passwordHash'))
})

test('a session is tied to the credential it was opened with', async () => {
  const c = await signIn(C, 'custom-pass')
  const { passwordHash } = await db.collection('students').findOne({ _id: C })
  await db.collection('students').updateOne({ _id: C }, { $set: { passwordHash: await hashPassword('other') } })
  assert.equal((await c('GET', 'auth')).user, null)
  await db.collection('students').updateOne({ _id: C }, { $set: { passwordHash } })
})

test('password change signs out other devices', async () => {
  const [b, otherDevice] = [await signIn(B, 'pass-of-b'), await signIn(B, 'pass-of-b')]
  const change = async (currentPassword, newPassword) => (await b('PUT', 'auth', { currentPassword, newPassword })).status
  assert.equal(await change('wrong', 'Brand-new-1'), 400)
  assert.equal(await change(undefined, 'Brand-new-1'), 400)
  assert.equal(await change('pass-of-b', 'short'), 400)
  assert.equal(await change('pass-of-b', 'pass-of-b'), 400)
  for (const weak of ['20070101', 'alllowercase1!', 'ALLUPPERCASE1!', 'NoNumber!', 'NoSymbol123', 'Ab1!']) assert.equal(await change('pass-of-b', weak), 400, weak)
  assert.equal(await change('pass-of-b', 'Brand-new-1'), 200)
  assert.equal((await b('GET', 'auth')).user.username, B)
  assert.equal((await otherDevice('GET', 'auth')).user, null)
  assert.equal((await client()('POST', 'auth', { username: B, password: 'pass-of-b' })).status, 401)
})

test('a reset gives a working password that the owner may change', async () => {
  const admin = await signIn(ADMIN, 'admin-pass')
  const before = await signIn(B, 'Brand-new-1')
  const { firstPassword, doc } = await admin('PATCH', 'auth', { studentId: B })
  assert.match(firstPassword, /^[2-9A-HJKMNP-Z]{10}$/)
  assert.ok(!JSON.stringify(doc).includes('passwordHash'))
  assert.equal((await before('GET', 'auth')).user, null)
  assert.equal((await client()('POST', 'auth', { username: B, password: 'Brand-new-1' })).status, 401)

  const b = await signIn(B, firstPassword)
  assert.equal((await b('GET', 'auth')).student.username, B)
  assert.equal((await (await openTab(b))({ selections: { C0: 'X2' } })).status, 200)
  await signIn(B, firstPassword) // it keeps working
  assert.equal((await b('PUT', 'auth', { newPassword: 'My-own-pass1' })).status, 400)
  assert.equal((await b('PUT', 'auth', { currentPassword: firstPassword, newPassword: 'My-own-pass1' })).status, 200)
  assert.equal((await client()('POST', 'auth', { username: B, password: firstPassword })).status, 401)
})

test('admin changes persist and reach students', async () => {
  const admin = await signIn(ADMIN, 'admin-pass')
  const list = async (r) => (await admin('GET', r)).docs
  const course = { courseCode: 'Y2', bucket: 'C1', name: 'New course', credits: 3, lectureHours: 3, components: ['L'], active: true }
  assert.equal((await admin('POST', 'courses', { ...course, bucket: 'NOPE' })).status, 400)
  assert.equal((await admin('POST', 'courses', course)).status, 200)
  assert.equal((await admin('POST', 'courses', course)).status, 409)
  assert.equal((await admin('PUT', 'courses?id=Y1', course)).status, 400)
  assert.equal((await admin('PUT', 'courses?id=Y2', { ...course, name: 'Renamed' })).doc.name, 'Renamed')
  assert.equal((await admin('DELETE', 'buckets?id=C1')).status, 409)

  const lecturer = { employeeId: 'F9', facultyName: 'Dr Nine', section: 'S - 7', component: ['L'], courseCode: 'X1, Y2' }
  assert.equal((await admin('POST', 'faculty', { ...lecturer, courseCode: 'NOPE' })).status, 400)
  assert.equal((await admin('POST', 'faculty', lecturer)).doc.courseName, 'Course X1, Renamed')

  const a = await signIn(A, 'pass-of-a')
  const me = await a('GET', 'auth')
  assert.ok(me.buckets[1].subjects.some((s) => s.name === 'Renamed'))
  assert.deepEqual(me.faculty.find((f) => f.id === 'F9').subjects, ['Course X1', 'Renamed'])
  await admin('PUT', 'courses?id=Y2', { ...course, active: false })
  assert.ok(!(await a('GET', 'auth')).buckets[1].subjects.some((s) => s.code === 'Y2'))

  const student = { username: '2400000009', name: 'New Student', dateOfBirth: '2006-09-09', cluster: 'Cluster 2', counselor: { name: 'Dr C' }, passwordHash: 'x' }
  const created = await admin('POST', 'students', { ...student, mobileNumber: '+91 98765 43210' })
  assert.equal(created.firstPassword, '9876543210')
  const added = await signIn('2400000009', created.firstPassword)
  assert.equal((await added('PUT', 'auth', { currentPassword: '9876543210', newPassword: '9876543210' })).status, 400)
  assert.equal((await added('PUT', 'auth', { currentPassword: '9876543210', newPassword: 'Added-pass1' })).status, 200)
  assert.equal((await client()('POST', 'auth', { username: '2400000009', password: '9876543210' })).status, 401)
  assert.equal((await (await openTab(added))({ selections: { C0: 'X2' } })).status, 200)
  assert.ok((await list('registrations')).some((r) => r._id === '2400000009'))
  // Editing a student must not touch the password they chose.
  const c = (await list('students')).find((s) => s.username === C)
  assert.equal((await admin('PUT', `students?id=${C}`, { ...c, name: 'Edited' })).status, 200)
  await signIn(C, 'custom-pass')

  assert.equal((await admin('DELETE', 'students?id=2400000009')).status, 200)
  assert.equal((await added('GET', 'auth')).user, null)
  assert.ok(!(await list('registrations')).some((r) => r._id === '2400000009'))
})

test('admins can see a student password; the database and everyone else cannot', async () => {
  const admin = await signIn(ADMIN, 'admin-pass')
  const id = '2400000060'
  const look = async (api = admin) => (await api('GET', `students?id=${id}`)).password
  const stored = () => db.collection('students').findOne({ _id: id })
  await admin('POST', 'students', { username: id, name: 'Look Up', dateOfBirth: '2006-01-01', cluster: 'Cluster 1', mobileNumber: '+91 90000 66666' })
  assert.equal(await look(), '9000066666')
  const student = client()
  const opened = await student('POST', 'auth', { username: id, password: '9000066666' })
  assert.deepEqual([opened.student.username, opened.buckets.length > 0, opened.registration.selections], [id, true, {}]) // one request opens the portal

  assert.equal((await student('PUT', 'auth', { currentPassword: '9000066666', newPassword: 'Secret-77é' })).status, 200)
  assert.equal(await look(), 'Secret-77é')
  const first = await stored()
  assert.ok(first.passwordCipher && !JSON.stringify(first).includes('Secret-77'))
  // Nobody else gets it, and the encrypted copy never leaves the server.
  assert.equal((await client()('GET', `students?id=${id}`)).status, 401)
  assert.equal((await student('GET', `students?id=${id}`)).status, 403)
  for (const answer of [await student('GET', 'auth'), await admin('GET', 'students')]) assert.ok(!/passwordCipher|passwordHash|Secret-77/.test(JSON.stringify(answer)))
  assert.ok(!('passwordCipher' in (await student('POST', 'auth', { username: id, password: 'Secret-77é' })).student))

  // It follows the password, and a copy from another time or student does not open.
  assert.equal((await student('PUT', 'auth', { currentPassword: 'Secret-77é', newPassword: 'Other-88x' })).status, 200)
  assert.equal(await look(), 'Other-88x')
  const second = await stored()
  await db.collection('students').updateOne({ _id: id }, { $set: { passwordCipher: first.passwordCipher } })
  assert.equal(await look(), null)
  await db.collection('students').updateOne({ _id: id }, { $set: { passwordCipher: second.passwordCipher } })
  assert.equal(await look(), 'Other-88x')
  // A password chosen before this existed cannot be shown until it is reset.
  await db.collection('students').updateOne({ _id: id }, { $unset: { passwordCipher: '' } })
  assert.equal(await look(), null)
  assert.equal((await admin('PATCH', 'auth', { studentId: id })).firstPassword, '9000066666')
  assert.equal((await stored()).passwordCipher, null)
  assert.equal(await look(), '9000066666')

  const views = await db.collection('password_views').find({ studentId: id }).toArray()
  assert.ok(views.length >= 7 && views.every((v) => v.adminId === ADMIN && v.at))
  assert.equal((await admin('GET', 'students?id=2400000999')).status, 404)
  await admin('DELETE', `students?id=${id}`)
})

test('bulk exports match what students chose', async () => {
  const a = await signIn(A, 'pass-of-a')
  await (await openTab(a))({
    selections: { C0: 'X1', C1: 'NONE' },
    preferences: { 'X1-L': ['F2', 'F1', ''], 'X1-S-L1-R1': 'B', 'X1-S-L1-R2': 'A' },
  })
  const admin = await signIn(ADMIN, 'admin-pass')
  const data = {}
  for (const list of ['students', 'faculty', 'buckets', 'courses', 'registrations']) data[list] = (await admin('GET', list)).docs
  const table = (key) => {
    const [header, ...rows] = exportRows(key, data)
    for (const row of rows) assert.equal(row.length, header.length, key)
    return rows.map((row) => Object.fromEntries(header.map((h, i) => [h, row[i]])))
  }
  for (const [key] of bulkExports) assert.ok(!toCsv(exportRows(key, data)).includes('passwordHash'))
  const summary = table('registrations')
  assert.equal(summary.length, data.students.length)
  const mine = summary.find((r) => r['Student ID'] === A)
  assert.deepEqual([mine.Status, mine.Credits, mine['C0 SDC'], mine['C1 PCC']], ['All courses chosen', 2, 'X1 Course X1', 'NONE'])
  assert.equal(summary.find((r) => r['Student ID'] === NO_HASH).Status, 'Not started')
  const prefs = table('preferences').filter((r) => r['Student ID'] === A)
  assert.deepEqual(prefs.map((r) => [r.Component, r['1st Preference'], r['2nd Preference'], r['3rd Preference']]), [
    ['Lecture (L)', 'Dr F2 (F2) S - 03', 'Dr F1 (F1) S - 02', ''],
    ['Skill (S)', '03B > 03A', '', ''],
  ])
  assert.equal(toCsv([['=1+1', '+91 98765 43210', 'a "b"', '-x', true]]), '﻿"\'=1+1","+91 98765 43210","a ""b""","\'-x","Yes"\r\n')
})

test('a removed lecturer or course must be chosen again', async () => {
  const a = await signIn(A, 'pass-of-a')
  const admin = await signIn(ADMIN, 'admin-pass')
  const lecturer = { employeeId: 'F8', facultyName: 'Dr Eight', component: ['L'], courseCode: 'X1' }
  const course = { courseCode: 'Y8', bucket: 'C1', name: 'Short-lived', credits: 1, components: ['L'], active: true }
  await admin('POST', 'faculty', lecturer)
  await admin('POST', 'courses', course)
  await (await openTab(a))({
    selections: { C0: 'X1', C1: 'Y8' },
    preferences: { 'X1-L': ['F8', 'F1', 'F2'], 'X1-S-L1-R1': 'A', 'X1-S-L2-R1': 'B' },
  })
  await admin('DELETE', 'faculty?id=F8')
  await admin('DELETE', 'courses?id=Y8')
  const { registration } = await a('GET', 'auth')
  assert.deepEqual(registration.selections, { C0: 'X1' })
  assert.deepEqual(registration.preferences, { 'X1-L': ['', 'F1', 'F2'], 'X1-S-L2-R1': 'B' })
  const data = {}
  for (const list of ['students', 'buckets', 'courses', 'registrations']) data[list] = (await admin('GET', list)).docs
  assert.equal(exportRows('registrations', data).find((r) => r[0] === A)[4], 'In progress')
  // And the student can carry on from there.
  assert.equal((await (await openTab(a))({ selections: { C0: 'X1' }, preferences: { 'X1-L': ['F3', 'F1', 'F2'] } })).status, 200)
})

test('bulk import overwrites by ID, never duplicates, and is logged', async () => {
  const admin = await signIn(ADMIN, 'admin-pass')
  const check = (list, records, replace = false) => admin('PATCH', list, { records, replace, dryRun: true })
  let files = 0
  const save = (list, records) => admin('PATCH', list, { records, log: { id: `import-${++files}`, file: `${list}.csv`, total: records.length } })
  // Every export imports back as "no changes".
  for (const active of ['Students', 'Faculty', 'Courses', 'Buckets']) {
    const list = active.toLowerCase()
    const { docs } = await admin('GET', list)
    const same = toRecords(active, parseCsv(toCsv(exportRows(list, { [list]: docs }))))
    assert.equal((await save(list, same)).status, 200)
    const plan = await check(list, same, true)
    assert.deepEqual([plan.created, plan.updated, plan.unchanged, plan.removed], [0, 0, docs.length, 0], active)
  }

  const records = toRecords('Students', parseCsv(
    `student id;Student Name;Date of Birth;Mobile Number;Cluster Allocation;Counselor Name\r\n${C};"Semi; ""Colon""";;;;\r\n\r\n2400000050;New One;31/01/2006;98765 43210;Cluster 1;Dr Z\r\n`,
  ))
  assert.deepEqual(records.map((r) => r.row), [2, 4])
  const before = await db.collection('students').findOne({ _id: C })
  const plan = await check('students', records)
  assert.deepEqual([plan.created, plan.updated, plan.removed], [1, 1, 0])
  assert.equal(await db.collection('students').countDocuments({ _id: '2400000050' }), 0)
  assert.equal((await save('students', records)).created, 1)
  const after = await db.collection('students').findOne({ _id: C })
  assert.equal(after.name, 'Semi; "Colon"')
  assert.deepEqual([after.passwordHash, after.dateOfBirth, after.cluster, after.counselor], [before.passwordHash, before.dateOfBirth, before.cluster, before.counselor])
  const added = await (await signIn('2400000050', '9876543210'))('GET', 'auth')
  assert.deepEqual([added.student.dateOfBirth, added.student.counselor.name], ['2006-01-31', 'Dr Z'])

  // The password follows the mobile number, by import or by form, until the student chooses one.
  const number = (mobileNumber) => [{ row: 2, record: { username: '2400000050', mobileNumber } }]
  assert.equal((await check('students', number('9000011111'))).newNumbers, 1)
  await save('students', number('9000011111'))
  assert.equal((await client()('POST', 'auth', { username: '2400000050', password: '9876543210' })).status, 401)
  await signIn('2400000050', '9000011111')
  const row = (await admin('GET', 'students')).docs.find((s) => s.id === '2400000050')
  assert.equal((await admin('PUT', 'students?id=2400000050', { ...row, mobileNumber: '9000022222' })).firstPassword, '9000022222')
  const own = await signIn('2400000050', '9000022222')
  await own('PUT', 'auth', { currentPassword: '9000022222', newPassword: 'Chosen-pass1' })
  await save('students', number('9000033333'))
  assert.equal((await admin('PUT', 'students?id=2400000050', { ...row, mobileNumber: '9000044444' })).firstPassword, undefined)
  await signIn('2400000050', 'Chosen-pass1')

  // All problems are listed with their rows, and nothing is saved.
  const good = { username: '2400000051', name: 'X', dateOfBirth: '2006-01-01', cluster: 'Cluster 1', mobileNumber: '9876543210' }
  const bad = [
    { row: 2, record: good }, { row: 3, record: good }, { row: 4, record: { ...good, username: '2400000052', mobileNumber: '' } },
    { row: 5, record: { ...good, username: ADMIN } }, { row: 6, record: { ...good, username: { $ne: 1 } } }, { row: 7 }, null,
  ]
  const { problems } = await check('students', bad)
  assert.deepEqual(problems.map((p) => p.row), [3, 4, 5, 6, 7, null])
  assert.match(problems[0].message, /Duplicate: 2400000051 is already in row 2/)
  assert.equal((await save('students', bad)).status, 400)
  assert.equal(await db.collection('students').countDocuments({ _id: '2400000051' }), 0)
  assert.match((await check('faculty', [{ row: 2, record: { employeeId: 'F1', courseCode: 'NOPE' } }])).problems[0].message, /Unknown course code: NOPE/)
  assert.throws(() => toRecords('Students', parseCsv('Foo\n1')), /does not look like/)

  // Same ID in other letters is the same record; "replace" then removes what the file leaves out.
  const file = [{ row: 2, record: { employeeId: 'f1', facultyName: 'Renamed' } }, { row: 3, record: { employeeId: 'N1', facultyName: 'New', component: ['L'], courseCode: 'X1' } }]
  const total = await db.collection('faculty').countDocuments()
  const swap = await check('faculty', file, true)
  assert.deepEqual([swap.created, swap.updated, swap.removed], [1, 1, total - 1])
  const log = { id: 'swap', file: 'faculty.csv', total: 2 }
  const { ids } = await admin('PATCH', 'faculty', { records: file, log })
  assert.deepEqual(ids, ['F1', 'N1'])
  assert.equal((await admin('PATCH', 'faculty', { keep: ids, expected: 1, log })).status, 409)
  assert.equal((await admin('PATCH', 'faculty', { keep: [], expected: total + 1, log })).status, 400)
  assert.equal((await admin('PATCH', 'faculty', { keep: ids, expected: swap.removed, log })).removed, total - 1)
  assert.deepEqual((await db.collection('faculty').distinct('_id')).sort(), ['F1', 'N1'])
  assert.match((await check('buckets', [{ row: 2, record: { code: 'C0' } }], true)).message, /still have courses: C1/)

  const [last] = (await admin('GET', 'imports')).docs
  assert.deepEqual(
    [last.adminId, last.adminName, last.resource, last.file, last.created, last.updated, last.removed, last.rows],
    [ADMIN, 'Admin', 'faculty', 'faculty.csv', 1, 1, total - 1, 2],
  )
  assert.ok(Date.now() - new Date(last.at) < 60000)

  const student = await signIn(A, 'pass-of-a')
  assert.equal((await client()('PATCH', 'students', { records })).status, 401)
  assert.equal((await student('PATCH', 'students', { records })).status, 403)
  assert.equal((await student('GET', 'imports')).status, 403)
  await admin('DELETE', 'students?id=2400000050')
})

test('admins can manage admin accounts but not lock themselves out', async () => {
  const admin = await signIn(ADMIN, 'admin-pass')
  const NEW = '9000000003'
  const body = { username: NEW, name: 'Second', email: 's@example.com', passwordHash: 'x' }
  assert.equal((await admin('POST', 'admins', { ...body, username: 'abc' })).status, 400)
  assert.equal((await admin('POST', 'admins', { ...body, username: A })).status, 409) // a student
  const { firstPassword, doc } = await admin('POST', 'admins', body)
  assert.match(firstPassword, /^[2-9A-HJKMNP-Z]{10}$/)
  assert.deepEqual([doc.username, doc.email], [NEW, 's@example.com'])
  assert.ok(!JSON.stringify(await admin('GET', 'admins')).includes('passwordHash'))
  const seen = Object.fromEntries((await admin('GET', 'admins')).docs.map((d) => [d.id, d.lastActiveAt]))
  assert.ok(seen[ADMIN] && !seen[NEW])
  const second = await signIn(NEW, firstPassword)
  assert.deepEqual((await second('GET', 'auth')).user, { username: NEW, name: 'Second', role: 'admin', email: 's@example.com' })
  assert.equal((await admin('PUT', `admins?id=${NEW}`, { ...body, name: 'Renamed' })).doc.name, 'Renamed')
  assert.equal((await second('GET', 'auth')).user.name, 'Renamed') // editing keeps the password

  const reset = await admin('PATCH', 'auth', { adminId: NEW })
  assert.equal((await second('GET', 'auth')).user, null)
  const again = await signIn(NEW, reset.firstPassword)
  assert.equal((await admin('PATCH', 'auth', { adminId: ADMIN })).status, 400)
  assert.equal((await admin('PATCH', 'auth', { adminId: { $ne: 1 } })).status, 404)
  assert.equal((await admin('DELETE', `admins?id=${ADMIN}`)).status, 400)
  assert.equal((await admin('PATCH', 'admins', { records: [{ row: 2, record: body }] })).status, 404)
  const student = await signIn(A, 'pass-of-a')
  for (const [method, path, data] of [['GET', 'admins'], ['POST', 'admins', body], ['DELETE', `admins?id=${NEW}`], ['PATCH', 'auth', { adminId: NEW }]]) {
    assert.equal((await student(method, path, data)).status, 403, `${method} ${path}`)
  }
  assert.equal((await admin('DELETE', `admins?id=${NEW}`)).status, 200)
  assert.equal((await again('GET', 'auth')).user, null)
})

test('password guessing is rate limited', async () => {
  const api = client()
  // Trying one password on everyone.
  let blockedAt = 0
  for (let i = 0; i < 320 && !blockedAt; i++) {
    const { status } = await api('POST', 'auth', { username: String(2410000000 + i), password: 'password1' })
    if (status === 429) blockedAt = i
  }
  assert.ok(blockedAt > 200, `blocked at ${blockedAt}`)
  await db.collection('rate_limits').deleteMany({})
  // Trying many passwords on one account.
  const statuses = []
  for (let i = 0; i < 21; i++) statuses.push((await api('POST', 'auth', { username: '2488888888', password: 'guess' })).status)
  assert.ok(statuses.includes(429), statuses.join())
})

test('one account cannot flood the API, and others are unaffected', async () => {
  await db.collection('rate_limits').deleteMany({})
  const [a, c] = [await signIn(A, 'pass-of-a'), await signIn(C, 'custom-pass')]
  // 650 is more than two one-minute windows allow, in case the minute turns mid-test.
  const statuses = (await Promise.all(Array.from({ length: 650 }, () => a('GET', 'auth')))).map((r) => r.status)
  const count = (status) => statuses.filter((s) => s === status).length
  assert.ok(count(200) >= 300 && count(429) >= 50, `200: ${count(200)}, 429: ${count(429)}`)
  assert.equal(count(200) + count(429), 650)
  assert.equal((await c('GET', 'auth')).status, 200)
})
