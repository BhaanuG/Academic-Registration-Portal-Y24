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
const randomPassword = () => Array.from({ length: 10 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('')

/**
 * A first password and the fields that store it. It keeps working until the owner changes it in My Profile.
 * Students get their mobile number (the department's choice: easy to hand out, but anyone who
 * knows the number can sign in until it is changed). Without a valid number it is random.
 */
export async function issueFirstPassword(mobileNumber) {
  const digits = lastTenDigits(mobileNumber)
  const password = digits.length === 10 ? digits : randomPassword()
  return {
    password,
    fields: { passwordHash: await hashPassword(password) },
  }
}

const lastTenDigits = (mobileNumber) => String(mobileNumber || '').replace(/\D/g, '').slice(-10)

/** The student's password if it is still their mobile number. One they chose cannot be read back: null. */
export async function currentNumberPassword(student) {
  const number = lastTenDigits(student.mobileNumber)
  return number.length === 10 && student.passwordHash && (await verifyPassword(number, student.passwordHash)) ? number : null
}

/**
 * When a student's mobile number changes, the password follows it, unless the student chose their own.
 * Returns the new password with the update that stores it, or null if the password stays.
 */
export async function passwordForNewNumber(student, mobileNumber) {
  const [before, after] = [lastTenDigits(student.mobileNumber), lastTenDigits(mobileNumber)]
  if (after.length !== 10 || after === before) return null
  if (before.length === 10 && student.passwordHash && !(await currentNumberPassword(student))) return null
  const { password, fields } = await issueFirstPassword(after)
  // Matching the old hash: a password the student chooses at this very moment wins.
  return { password, update: { filter: { _id: student._id, passwordHash: student.passwordHash }, update: { $set: fields } } }
}
