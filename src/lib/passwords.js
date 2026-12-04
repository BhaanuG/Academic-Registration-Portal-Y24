import crypto from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(crypto.scrypt)

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  return `${salt}:${(await scrypt(password, salt, 32)).toString('hex')}`
}

// Compared against when the account does not exist, so response time does not reveal that.
const NO_ACCOUNT = `${'0'.repeat(32)}:${'0'.repeat(64)}`

export async function verifyPassword(password, stored) {
  const [salt, hash] = (stored || NO_ACCOUNT).split(':')
  return crypto.timingSafeEqual(await scrypt(password, salt, 32), Buffer.from(hash, 'hex'))
}

// No 0/O, 1/I/L: these get read aloud and typed from paper. About 49 bits.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const oneTimePassword = () => Array.from({ length: 10 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('')

/**
 * A first password the owner must replace when they sign in, and the fields that store it.
 * Students get their mobile number (the department's choice: easy to hand out, but anyone who
 * knows the number can claim the account first). Without a valid number it is random.
 */
export async function issueOneTimePassword(mobileNumber) {
  const digits = String(mobileNumber || '').replace(/\D/g, '').slice(-10)
  const password = digits.length === 10 ? digits : oneTimePassword()
  return {
    password,
    fields: { passwordHash: await hashPassword(password), mustChangePassword: true },
  }
}
