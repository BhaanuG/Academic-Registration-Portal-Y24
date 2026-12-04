import { getDb, handler, HttpError } from '@/lib/db'
import { loadCatalogue } from '@/lib/catalogue'
import { hashPassword, issueOneTimePassword, verifyPassword } from '@/lib/passwords'
import { accountCollection, endSession, getAccount, requireAccount, startSession } from '@/lib/portal-auth'
import { toAdminRow } from '@/lib/records'

const MINUTE = 60 * 1000
const LIMITS = [
  // Across all accounts: stops one address trying common passwords on everyone.
  // High because a whole campus can share one address; only failures count.
  { perAccount: false, windowMs: 60 * MINUTE, max: 300, message: 'Too many failed attempts from this network. Try again in an hour.' },
  { perAccount: true, windowMs: 5 * MINUTE, max: 10, message: 'Too many attempts. Try again in 5 minutes.' },
  { perAccount: true, windowMs: 24 * 60 * MINUTE, max: 50, message: 'Too many attempts today. Try again tomorrow or contact the administrator.' },
]

const isId = (value) => typeof value === 'string' && /^\d{10}$/.test(value)
const publicUser = (a) => ({
  username: a._id,
  name: a.name,
  role: a.role,
  mustChangePassword: Boolean(a.mustChangePassword),
})

// Counted in the database because serverless instances do not share memory. Per network
// address, so nobody can lock a student out from elsewhere; someone on the same shared
// address still can, slowly, since refused attempts do not reach the daily limit.
async function countAttempt(db, request, username) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  const attempts = db.collection('login_attempts')
  const ids = []
  for (const { perAccount, windowMs, max, message } of LIMITS) {
    const window = Math.floor(Date.now() / windowMs)
    const _id = `${ip}|${perAccount ? username : '*'}|${windowMs}|${window}`
    const { count } = await attempts.findOneAndUpdate(
      { _id },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * windowMs) } },
      { upsert: true, returnDocument: 'after' },
    )
    if (count > max) throw new HttpError(429, message)
    ids.push(_id)
  }
  const [shared, ...own] = ids
  return () =>
    Promise.all([attempts.updateOne({ _id: shared }, { $inc: { count: -1 } }), attempts.deleteMany({ _id: { $in: own } })])
}

export const GET = handler(async () => {
  const account = await getAccount()
  if (!account) return { user: null }
  if (account.role === 'admin' || account.mustChangePassword) return { user: publicUser(account) }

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
      version: { writer: registration?.writer ?? null, seq: registration?.seq ?? null },
    },
  }
})

export const POST = handler(async (request) => {
  const body = await request.json().catch(() => null)
  const username = typeof body?.username === 'string' ? body.username.trim() : ''
  const password = body?.password
  if (!isId(username) || typeof password !== 'string' || !password || password.length > 200) {
    throw new HttpError(400, 'Enter a valid 10-digit ID and password.')
  }

  const db = await getDb()
  const clearAttempts = await countAttempt(db, request, username)

  const admin = await db.collection('admins').findOne({ _id: username })
  const role = admin ? 'admin' : 'student'
  const account = admin || (await db.collection('students').findOne({ _id: username }))
  const valid = await verifyPassword(password, account?.passwordHash)
  if (!account?.passwordHash || !valid) {
    throw new HttpError(401, 'The ID or password entered is incorrect.')
  }

  await clearAttempts()
  await startSession(role, username, account.passwordHash)
  return { user: publicUser({ ...account, role }) }
})

/** Choose your own password. The first time, the one-time password just used to sign in is proof enough. */
export const PUT = handler(async (request) => {
  const account = await requireAccount(null, { allowPending: true })
  const { currentPassword, newPassword } = (await request.json().catch(() => null)) || {}
  if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 200) {
    throw new HttpError(400, 'New password must be at least 8 characters.')
  }
  if (newPassword.includes(account._id) || /^[\d\s./-]+$/.test(newPassword)) {
    throw new HttpError(400, 'Do not use your ID, a date or only numbers as your password.')
  }
  const db = await getDb()
  if (!account.mustChangePassword) {
    if (typeof currentPassword !== 'string') throw new HttpError(400, 'Enter your current password.')
    const clearAttempts = await countAttempt(db, request, account._id)
    if (!(await verifyPassword(currentPassword, account.passwordHash))) {
      throw new HttpError(400, 'The current password entered is incorrect.')
    }
    await clearAttempts()
  }
  if (await verifyPassword(newPassword, account.passwordHash)) {
    throw new HttpError(400, 'Choose a password different from the current one.')
  }
  const passwordHash = await hashPassword(newPassword)
  // Matching the old hash means a reset that happened meanwhile wins.
  const { matchedCount } = await db.collection(accountCollection(account.role)).updateOne(
    { _id: account._id, passwordHash: account.passwordHash },
    { $set: { passwordHash }, $unset: { mustChangePassword: '' } },
  )
  if (!matchedCount) throw new HttpError(409, 'Your password was changed elsewhere. Please sign in again.')
  await startSession(account.role, account._id, passwordHash) // every other session is now signed out
  return {}
})

/** Admin: replace a student's password with a one-time password, shown once. */
export const PATCH = handler(async (request) => {
  await requireAccount('admin')
  const body = await request.json().catch(() => null)
  if (!isId(body?.studentId)) throw new HttpError(400, 'Enter a valid 10-digit Student ID.')
  const { password, fields } = await issueOneTimePassword()
  const student = await (await getDb())
    .collection('students')
    .findOneAndUpdate({ _id: body.studentId }, { $set: fields }, { returnDocument: 'after' })
  if (!student) throw new HttpError(404, 'Student record not found.')
  return { doc: toAdminRow.students(student), oneTimePassword: password }
})

export const DELETE = handler(async () => {
  await endSession()
  return {}
})
