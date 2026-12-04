// End-to-end API test. Starts the production build against a throwaway database
// with invented data, and drops that database afterwards.
//
//   npm run build && MONGODB_URI=mongodb://127.0.0.1:27017 npm test
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { after, before, test } from 'node:test'
import { MongoClient } from 'mongodb'
import { hashPassword, issueOneTimePassword } from '../src/lib/passwords.js'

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
  assert.equal((await tab1({ selections: { C0: 'X2' }, lastRoute: `/KLEF/3-2/${B}/x/My-Profile.php` })).status, 200)
  assert.equal((await phone('GET', 'auth')).registration.lastRoute, `/KLEF/3-2/${B}/x/My-Profile.php`)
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
  const kept = (await (await openTab(a))({ ...choice, lastRoute: `/KLEF/3-2/${A}/x/My-Profile.php` })).registration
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
  assert.equal(await change('wrong', 'brand-new-pass'), 400)
  assert.equal(await change(undefined, 'brand-new-pass'), 400)
  assert.equal(await change('pass-of-b', 'short'), 400)
  assert.equal(await change('pass-of-b', '2007-01-01'), 400)
  assert.equal(await change('pass-of-b', `${B}aa`), 400)
  assert.equal(await change('pass-of-b', 'pass-of-b'), 400)
  assert.equal(await change('pass-of-b', 'brand-new-pass'), 200)
  assert.equal((await b('GET', 'auth')).user.username, B)
  assert.equal((await otherDevice('GET', 'auth')).user, null)
  assert.equal((await client()('POST', 'auth', { username: B, password: 'pass-of-b' })).status, 401)
})

test('a one-time password only allows choosing a new one', async () => {
  const admin = await signIn(ADMIN, 'admin-pass')
  const before = await signIn(B, 'brand-new-pass')
  const { oneTimePassword, doc } = await admin('PATCH', 'auth', { studentId: B })
  assert.match(oneTimePassword, /^[2-9A-HJKMNP-Z]{10}$/)
  assert.ok(!JSON.stringify(doc).includes('passwordHash'))
  assert.equal((await before('GET', 'auth')).user, null)
  assert.equal((await client()('POST', 'auth', { username: B, password: 'brand-new-pass' })).status, 401)

  const b = await signIn(B, oneTimePassword)
  assert.deepEqual(Object.keys(await b('GET', 'auth')).sort(), ['ok', 'status', 'user'])
  assert.equal((await b('PUT', 'registration', { studentId: B, selections: {} })).status, 403)
  assert.equal((await b('PUT', 'auth', { newPassword: oneTimePassword })).status, 400)
  assert.equal((await b('PUT', 'auth', { newPassword: 'my-own-pass' })).status, 200)
  assert.equal((await b('GET', 'auth')).student.username, B)
  assert.equal((await client()('POST', 'auth', { username: B, password: oneTimePassword })).status, 401)

  // The same gate applies to admins.
  const issued = await issueOneTimePassword()
  await db.collection('admins').insertOne({ _id: '9000000002', name: 'New admin', ...issued.fields })
  const pending = await signIn('9000000002', issued.password)
  assert.equal((await pending('GET', 'students')).status, 403)
  assert.equal((await pending('PATCH', 'auth', { studentId: A })).status, 403)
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
  assert.equal(created.oneTimePassword, '9876543210')
  const added = await signIn('2400000009', created.oneTimePassword)
  assert.equal((await added('GET', 'auth')).user.mustChangePassword, true)
  assert.equal((await added('PUT', 'auth', { newPassword: '9876543210' })).status, 400)
  assert.equal((await added('PUT', 'auth', { newPassword: 'added-pass' })).status, 200)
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
