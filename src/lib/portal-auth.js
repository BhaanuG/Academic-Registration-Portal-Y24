import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import { getDb, HttpError } from './db'

const COOKIE = 'klef_portal_session'
const MAX_AGE = 60 * 60 * 8

function sign(input) {
  const secret = process.env.SESSION_SECRET || ''
  if (secret.length < 32 && process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET must be set to at least 32 characters')
  }
  return crypto.createHmac('sha256', secret || 'dev-only-secret').update(input).digest('base64url')
}

const cookieOptions = (maxAge) => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge,
})

export async function startSession(role, username) {
  const claims = Buffer.from(JSON.stringify({ role, username, iat: Date.now() })).toString('base64url')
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
  const account = await (await getDb())
    .collection(accountCollection(session.role))
    .findOne({ _id: session.username })
  // Deleted accounts and sessions older than the last credential change are signed out.
  if (!account || session.iat < (account.credentialsChangedAt || 0)) return null
  return { ...account, role: session.role }
}

export async function requireAccount(role) {
  const account = await getAccount()
  if (!account) throw new HttpError(401, 'Your session has expired. Please sign in again.')
  if (role && account.role !== role) throw new HttpError(403, 'You do not have access to this.')
  return account
}
