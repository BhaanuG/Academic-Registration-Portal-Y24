// End-to-end API test. Starts the production build against a throwaway database
// with invented data, and drops that database afterwards.
//
//   npm run build && MONGODB_URI=mongodb://127.0.0.1:27017 npm test
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { after, before, test } from 'node:test'
import { MongoClient } from 'mongodb'
import { hashLegacySha256, hashPassword, sha256 } from '../src/lib/passwords.js'

const uri = process.env.MONGODB_URI
if (!uri) throw new Error('Set MONGODB_URI to a MongoDB server the test may create a temporary database on.')
const dbName = `portal_e2e_${process.pid}_${Date.now()}`
const port = 3199
const base = `http://localhost:${port}/portal-api/`
const [ADMIN, A, B, C] = ['9000000001', '2400000001', '2400000002', '2400000003']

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

before(async () => {
  const student = (_id, dateOfBirth, extra) => ({ _id, name: `Student ${_id}`, dateOfBirth, cluster: 'Cluster 1', counselor: {}, ...extra })
  await db.collection('admins').insertOne({ _id: ADMIN, name: 'Admin', passwordHash: await hashLegacySha256(sha256('admin-pass')) })
  await db.collection('students').insertMany([
    student(A, '2006-01-02'),
    student(B, '2006-03-04'),
    student(C, '2006-05-06', { passwordHash: await hashPassword('custom-pass') }),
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

test('login form learns the credential type without learning who exists', async () => {
  const api = client()
  const check = async (id) => {
    const { role, usesPassword } = await api('GET', `auth?checkId=${id}`)
    return [role, usesPassword]
  }
  assert.deepEqual(await check(ADMIN), ['admin', true])
  assert.deepEqual(await check(C), ['student', true])
  assert.deepEqual(await check(A), ['student', false])
  assert.deepEqual(await check('2499999999'), ['student', false])
})

test('bad credentials, operator injection and forged cookies are refused', async () => {
  const api = client()
  assert.equal((await api('POST', 'auth', { username: A, password: '1999-01-01' })).status, 401)
  assert.equal((await api('POST', 'auth', { username: '2499999999', password: '1999-01-01' })).status, 401)
  assert.equal((await api('POST', 'auth', { username: { $ne: null }, password: { $ne: null } })).status, 400)
  const claims = Buffer.from(JSON.stringify({ role: 'admin', username: ADMIN, iat: Date.now() })).toString('base64url')
  const res = await fetch(base + 'students', { headers: { cookie: `klef_portal_session=${claims}.AAAA` } })
  assert.equal(res.status, 401)
})

test('concurrent students never overwrite each other', async () => {
  const [a, b] = await Promise.all([signIn(A, '2006-01-02'), signIn(B, '2006-03-04')])
  await Promise.all([
    a('PUT', 'registration', { studentId: A, selections: { C0: 'X1' }, preferences: {} }),
    b('PUT', 'registration', { studentId: B, selections: { C0: 'X2' }, preferences: {} }),
  ])
  const [meA, meB] = await Promise.all([a('GET', 'auth'), b('GET', 'auth')])
  assert.deepEqual([meA.user.username, meA.registration.selections], [A, { C0: 'X1' }])
  assert.deepEqual([meB.user.username, meB.registration.selections], [B, { C0: 'X2' }])
  assert.equal((await b('PUT', 'registration', { studentId: A, selections: {} })).status, 403)
})

test('a registration keeps only valid choices', async () => {
  const a = await signIn(A, '2006-01-02')
  const { registration } = await a('PUT', 'registration', {
    studentId: A,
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
  assert.deepEqual((await a('GET', 'auth')).registration, registration)
})

test('students cannot reach admin data and never receive hashes', async () => {
  const c = await signIn(C, 'custom-pass')
  assert.equal((await c('GET', 'students')).status, 403)
  assert.equal((await c('POST', 'courses', {})).status, 403)
  assert.equal((await c('DELETE', `students?id=${A}`)).status, 403)
  assert.equal((await c('PATCH', 'auth', { studentId: A, dateOfBirth: '2000-01-01' })).status, 403)
  const me = await c('GET', 'auth')
  assert.equal(me.student.hasPassword, true)
  assert.ok(!JSON.stringify(me).includes('passwordHash'))
})

test('password change, then admin reset to date of birth', async () => {
  const [b, otherDevice] = [await signIn(B, '2006-03-04'), await signIn(B, '2006-03-04')]
  assert.equal((await b('PUT', 'auth', { currentPassword: 'wrong', newPassword: 'brand-new-pass' })).status, 400)
  assert.equal((await b('PUT', 'auth', { currentPassword: '2006-03-04', newPassword: 'short' })).status, 400)
  assert.equal((await b('PUT', 'auth', { currentPassword: '2006-03-04', newPassword: 'brand-new-pass' })).status, 200)
  assert.equal((await b('GET', 'auth')).user.username, B)
  assert.equal((await otherDevice('GET', 'auth')).user, null)
  assert.equal((await client()('POST', 'auth', { username: B, password: '2006-03-04' })).status, 401)
  await signIn(B, 'brand-new-pass')

  const admin = await signIn(ADMIN, 'admin-pass')
  assert.equal((await admin('PATCH', 'auth', { studentId: B, dateOfBirth: '2006-02-31' })).status, 400)
  assert.equal((await admin('PATCH', 'auth', { studentId: B, dateOfBirth: '2006-03-05' })).doc.hasPassword, false)
  assert.equal((await b('GET', 'auth')).user, null)
  await signIn(B, '2006-03-05')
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

  const a = await signIn(A, '2006-01-02')
  const me = await a('GET', 'auth')
  assert.ok(me.buckets[1].subjects.some((s) => s.name === 'Renamed'))
  assert.deepEqual(me.faculty.find((f) => f.id === 'F9').subjects, ['Course X1', 'Renamed'])
  await admin('PUT', 'courses?id=Y2', { ...course, active: false })
  assert.ok(!(await a('GET', 'auth')).buckets[1].subjects.some((s) => s.code === 'Y2'))

  const student = { username: '2400000009', name: 'New Student', dateOfBirth: '2006-09-09', cluster: 'Cluster 2', counselor: { name: 'Dr C' }, passwordHash: 'x' }
  assert.equal((await admin('POST', 'students', student)).status, 200)
  const added = await signIn('2400000009', '2006-09-09')
  assert.equal((await added('PUT', 'registration', { studentId: '2400000009', selections: { C0: 'X2' } })).status, 200)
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
  const statuses = []
  for (let i = 0; i < 21; i++) statuses.push((await api('POST', 'auth', { username: '2488888888', password: 'guess' })).status)
  assert.ok(statuses.includes(429), statuses.join())
})
