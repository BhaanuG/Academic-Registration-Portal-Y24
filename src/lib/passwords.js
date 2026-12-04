import crypto from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(crypto.scrypt)
export const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex')

// scrypt runs over the SHA-256 hex so the old database's unsalted SHA-256
// hashes can be upgraded during migration without knowing the passwords.
export async function hashLegacySha256(sha256Hex) {
  const salt = crypto.randomBytes(16).toString('hex')
  return `${salt}:${(await scrypt(sha256Hex, salt, 32)).toString('hex')}`
}

export const hashPassword = (password) => hashLegacySha256(sha256(password))

export async function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':')
  if (!salt || !hash) return false
  const actual = await scrypt(sha256(password), salt, 32)
  const expected = Buffer.from(hash, 'hex')
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected)
}

/** Students sign in with their date of birth until they choose a password. */
export async function verifyCredential(account, input) {
  if (account.passwordHash) return verifyPassword(input, account.passwordHash)
  return Boolean(account.dateOfBirth) && input === account.dateOfBirth
}
