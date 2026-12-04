import { getDb, handler, HttpError } from '@/lib/db'
import { loadCatalogue } from '@/lib/catalogue'
import { chosenPasswordFields, hashPassword, issueFirstPassword, verifyPassword } from '@/lib/passwords'
import { accountCollection, endSession, getAccount, requireAccount, startSession } from '@/lib/portal-auth'
import { limitPasswordCheck } from '@/lib/rate-limit'
import { cleanRegistration, toAdminRow } from '@/lib/records'
import { weakPassword } from '@/portal/utils/validation'

const isId = (value) => typeof value === 'string' && /^\d{10}$/.test(value)
const publicUser = (a) => ({
  username: a._id,
  name: a.name,
  role: a.role,
  ...(a.role === 'admin' && { email: a.email }),
})

/** Everything the portal needs to open for this account. */
async function openPortal(db, account) {
  if (account.role === 'admin') return { user: publicUser(account) }

  const [{ visible, everything }, registration] = await Promise.all([
    loadCatalogue(db),
    db.collection('registrations').findOne({ _id: account._id }),
  ])
  const { role, ...student } = account
  return {
    user: publicUser(account),
    student: toAdminRow.students(student),
    ...visible,
    registration: {
      // Choices whose course or lecturer has since been removed show as pending, to be chosen again.
      ...cleanRegistration(registration, everything, registration || {}),
      lastRoute: registration?.lastRoute || null,
      version: { writer: registration?.writer ?? null, seq: registration?.seq ?? null },
    },
  }
}

export const GET = handler(async () => {
  const account = await getAccount()
  return account ? openPortal(await getDb(), account) : { user: null }
})

export const POST = handler(async (request) => {
  const body = await request.json().catch(() => null)
  const username = typeof body?.username === 'string' ? body.username.trim() : ''
  const password = body?.password
  if (!isId(username) || typeof password !== 'string' || !password || password.length > 200) {
    throw new HttpError(400, 'Enter a valid 10-digit ID and password.')
  }

  const db = await getDb()
  const [clearAttempts, admin, student] = await Promise.all([
    limitPasswordCheck(db, request, username),
    db.collection('admins').findOne({ _id: username }),
    db.collection('students').findOne({ _id: username }),
  ])
  const role = admin ? 'admin' : 'student'
  const account = admin || student
  const valid = await verifyPassword(password, account?.passwordHash)
  if (!account?.passwordHash || !valid) {
    throw new HttpError(401, 'The ID or password entered is incorrect.')
  }

  clearAttempts()
  await startSession(role, username, account.passwordHash)
  return openPortal(db, { ...account, role })
})

/** Change your own password (optional, from My Profile). */
export const PUT = handler(async (request) => {
  const account = await requireAccount()
  const { currentPassword, newPassword } = (await request.json().catch(() => null)) || {}
  const problem = typeof newPassword === 'string' && newPassword.length <= 200 ? weakPassword(newPassword) : 'Enter a new password.'
  if (problem) throw new HttpError(400, problem)
  const db = await getDb()
  if (typeof currentPassword !== 'string') throw new HttpError(400, 'Enter your current password.')
  const clearAttempts = await limitPasswordCheck(db, request, account._id)
  if (!(await verifyPassword(currentPassword, account.passwordHash))) {
    throw new HttpError(400, 'The current password entered is incorrect.')
  }
  clearAttempts()
  if (await verifyPassword(newPassword, account.passwordHash)) {
    throw new HttpError(400, 'Choose a password different from the current one.')
  }
  const fields =
    account.role === 'student' ? await chosenPasswordFields(account._id, newPassword) : { passwordHash: await hashPassword(newPassword) }
  // Matching the old hash means a reset that happened meanwhile wins.
  const { matchedCount } = await db.collection(accountCollection(account.role)).updateOne(
    { _id: account._id, passwordHash: account.passwordHash },
    { $set: fields },
  )
  if (!matchedCount) throw new HttpError(409, 'Your password was changed elsewhere. Please sign in again.')
  await startSession(account.role, account._id, fields.passwordHash) // every other session is now signed out
  return {}
})

/** Admin: put a student back on their first password, or give another admin a new random one. */
export const PATCH = handler(async (request) => {
  const account = await requireAccount('admin')
  const body = await request.json().catch(() => null)
  if (body?.adminId !== undefined) {
    if (body.adminId === account._id) throw new HttpError(400, 'Change your own password in My Profile.')
    const { password, fields } = await issueFirstPassword()
    const admin = await (await getDb())
      .collection('admins')
      .findOneAndUpdate({ _id: String(body.adminId) }, { $set: fields }, { returnDocument: 'after' })
    if (!admin) throw new HttpError(404, 'Admin account not found.')
    return { doc: toAdminRow.admins(admin), firstPassword: password }
  }
  if (!isId(body?.studentId)) throw new HttpError(400, 'Enter a valid 10-digit Student ID.')
  const students = (await getDb()).collection('students')
  const current = await students.findOne({ _id: body.studentId })
  if (!current) throw new HttpError(404, 'Student record not found.')
  const { password, fields } = await issueFirstPassword(current.mobileNumber)
  const student = await students.findOneAndUpdate({ _id: body.studentId }, { $set: fields }, { returnDocument: 'after' })
  if (!student) throw new HttpError(404, 'Student record not found.')
  return { doc: toAdminRow.students(student), firstPassword: password }
})

export const DELETE = handler(async () => {
  await endSession()
  return {}
})
