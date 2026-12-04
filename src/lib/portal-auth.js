import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import { getDb, HttpError } from './db'
import { limitAccount } from './rate-limit'

const COOKIE = 'klef_portal_session'
const MAX_AGE = 60 * 60 * 8

function sign(input) {
  const secret = process.env.SESSION_SECRET || ''
  // Required everywhere, not just in production: a preview can be public and use real data.
  if (secret.length < 32) throw new Error('SESSION_SECRET must be set to at least 32 characters')
  return crypto.createHmac('sha256', secret).update(input).digest('base64url')
}

const cookieOptions = (maxAge) => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge,
})

/** `passwordHash` is the one just verified: the session dies as soon as it is replaced, however the timing falls. */
export async function startSession(role, username, passwordHash) {
  const session = { role, username, iat: Date.now(), credential: sign(passwordHash) }
  const claims = Buffer.from(JSON.stringify(session)).toString('base64url')
  ;(await cookies()).set(COOKIE, `${claims}.${sign(claims)}`, cookieOptions(MAX_AGE))
}

export async function endSession() {
  ;(await cookies()).set(COOKIE, '', cookieOptions(0))
}

function readToken(token) {
  const [claims, sig] = String(token || '').split('.')
  if (!claims || !sig) return null
  const expected = Buffer.from(sign(claims))
  const actual = Buffer.from(sig)
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null
  const session = JSON.parse(Buffer.from(claims, 'base64url').toString('utf8'))
  return Date.now() - session.iat < MAX_AGE * 1000 ? session : null
}

export const accountCollection = (role) => (role === 'admin' ? 'admins' : 'students')

/** The signed-in account document plus its role, or null. */
export async function getAccount() {
  const session = readToken((await cookies()).get(COOKIE)?.value)
  if (!session) return null
  const db = await getDb()
  await limitAccount(db, session)
  const account = await db
    .collection(accountCollection(session.role))
    .findOne({ _id: session.username })
  if (!account?.passwordHash || session.credential !== sign(account.passwordHash)) return null
  return { ...account, role: session.role }
}

export async function requireAccount(role, { allowPending = false } = {}) {
  const account = await getAccount()
  if (!account) throw new HttpError(401, 'Your session has expired. Please sign in again.')
  if (account.mustChangePassword && !allowPending) throw new HttpError(403, 'Choose a new password first.')
  if (role && account.role !== role) throw new HttpError(403, 'You do not have access to this.')
  return account
}
