import { getDb, handler, HttpError } from '@/lib/db'
import { loadCatalogue } from '@/lib/catalogue'
import { hashPassword, verifyCredential } from '@/lib/passwords'
import { accountCollection, endSession, getAccount, requireAccount, startSession } from '@/lib/portal-auth'
import { dateOfBirth, InvalidRecord, toAdminRow } from '@/lib/records'

const WINDOW_MS = 5 * 60 * 1000
const MAX_ATTEMPTS = 10

const isId = (value) => typeof value === 'string' && /^\d{10}$/.test(value)
const publicUser = (a) => ({ username: a._id, name: a.name, role: a.role })

// Counted in the database because serverless instances do not share memory.
async function countAttempt(db, request, username) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  const window = Math.floor(Date.now() / WINDOW_MS)
  const _id = `${ip}|${username}|${window}`
  const { count } = await db.collection('login_attempts').findOneAndUpdate(
    { _id },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * WINDOW_MS) } },
    { upsert: true, returnDocument: 'after' },
  )
  if (count > MAX_ATTEMPTS) throw new HttpError(429, 'Too many attempts. Try again in 5 minutes.')
  return () => db.collection('login_attempts').deleteOne({ _id })
}

export const GET = handler(async (request) => {
  const { searchParams } = new URL(request.url)

  // Login form: which credential field to show. Unknown IDs look like a
  // student who has not set a password, so this does not reveal who exists.
  const checkId = searchParams.get('checkId')
  if (checkId !== null) {
    if (!isId(checkId)) throw new HttpError(400, 'Enter a valid 10-digit ID.')
    const db = await getDb()
    if (await db.collection('admins').findOne({ _id: checkId })) return { role: 'admin', usesPassword: true }
    const student = await db.collection('students').findOne({ _id: checkId })
    return { role: 'student', usesPassword: Boolean(student?.passwordHash) }
  }

  const account = await getAccount()
  if (!account) return { user: null }
  if (account.role === 'admin') return { user: publicUser(account) }

  const db = await getDb()
  const [catalogue, registration] = await Promise.all([
    loadCatalogue(db),
    db.collection('registrations').findOne({ _id: account._id }),
  ])
  const { role, ...student } = account
  return {
    user: publicUser(account),
    student: toAdminRow.students(student),
    ...catalogue,
    registration: {
      selections: registration?.selections || {},
      preferences: registration?.preferences || {},
      lastRoute: registration?.lastRoute || null,
    },
  }
})

export const POST = handler(async (request) => {
  const body = await request.json().catch(() => null)
  const username = typeof body?.username === 'string' ? body.username.trim() : ''
  const password = body?.password
  if (!isId(username) || typeof password !== 'string' || !password || password.length > 200) {
    throw new HttpError(400, 'Enter a valid 10-digit ID and credential.')
  }

  const db = await getDb()
  const clearAttempts = await countAttempt(db, request, username)

  const admin = await db.collection('admins').findOne({ _id: username })
  const role = admin ? 'admin' : 'student'
  const account = admin || (await db.collection('students').findOne({ _id: username }))
  if (!account || !(await verifyCredential(account, password))) {
    throw new HttpError(401, 'The ID or credential entered is incorrect.')
  }

  await clearAttempts()
  await startSession(role, username)
  return { user: publicUser({ ...account, role }) }
})

/** Change your own password. */
export const PUT = handler(async (request) => {
  const account = await requireAccount()
  const { currentPassword, newPassword } = (await request.json().catch(() => null)) || {}
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 200) {
    throw new HttpError(400, 'New password must be at least 8 characters.')
  }
  const db = await getDb()
  const clearAttempts = await countAttempt(db, request, account._id)
  if (!(await verifyCredential(account, currentPassword))) {
    throw new HttpError(400, 'The current password entered is incorrect.')
  }
  await clearAttempts()
  await db.collection(accountCollection(account.role)).updateOne(
    { _id: account._id },
    { $set: { passwordHash: await hashPassword(newPassword), credentialsChangedAt: Date.now() } },
  )
  await startSession(account.role, account._id) // every other session is now signed out
  return {}
})

/** Admin: reset a student back to signing in with their date of birth. */
export const PATCH = handler(async (request) => {
  await requireAccount('admin')
  const body = await request.json().catch(() => null)
  if (!isId(body?.studentId)) throw new HttpError(400, 'Enter a valid 10-digit Student ID.')
  let dob
  try {
    dob = dateOfBirth(body.dateOfBirth)
  } catch (err) {
    throw err instanceof InvalidRecord ? new HttpError(400, err.message) : err
  }
  const student = await (await getDb()).collection('students').findOneAndUpdate(
    { _id: body.studentId },
    { $set: { dateOfBirth: dob, credentialsChangedAt: Date.now() }, $unset: { passwordHash: '' } },
    { returnDocument: 'after' },
  )
  if (!student) throw new HttpError(404, 'Student record not found.')
  return { doc: toAdminRow.students(student) }
})

export const DELETE = handler(async () => {
  await endSession()
  return {}
})
