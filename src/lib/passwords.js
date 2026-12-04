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
    fields: { passwordHash: await hashPassword(password), passwordCipher: null },
  }
}

const lastTenDigits = (mobileNumber) => String(mobileNumber || '').replace(/\D/g, '').slice(-10)

/** The student's password if it is still their mobile number, else null. */
export async function currentNumberPassword(student) {
  const number = lastTenDigits(student.mobileNumber)
  return number.length === 10 && student.passwordHash && (await verifyPassword(number, student.passwordHash)) ? number : null
}

// Sign-in only ever uses the hash. The department also wants admins to be able to tell a student the
// password they chose, so that one is kept encrypted too (AES-256-GCM). The key comes from
// SESSION_SECRET, which is not in the database: a copy of the database alone reveals nothing.
// Changing SESSION_SECRET makes these unreadable; signing in keeps working.
function cipherKey() {
  const secret = process.env.SESSION_SECRET || ''
  if (secret.length < 32) throw new Error('SESSION_SECRET must be set to at least 32 characters')
  return Buffer.from(crypto.hkdfSync('sha256', secret, 'klef-portal', 'student-password-view', 32))
}
// Ties the encrypted copy to one student and one hash, so it cannot be moved or outlive a change.
const boundTo = (id, passwordHash) => Buffer.from(`${id}|${passwordHash}`)

/** The fields that store a password a student chose. */
export async function chosenPasswordFields(studentId, password) {
  const passwordHash = await hashPassword(password)
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', cipherKey(), iv).setAAD(boundTo(studentId, passwordHash))
  const data = Buffer.concat([cipher.update(password, 'utf8'), cipher.final()])
  return { passwordHash, passwordCipher: [iv, cipher.getAuthTag(), data].map((b) => b.toString('base64')).join('.') }
}

/** For admins: the password this student signs in with, or null if it cannot be shown. */
export async function readStudentPassword(student) {
  if (student.passwordCipher) {
    try {
      const [iv, tag, data] = student.passwordCipher.split('.').map((part) => Buffer.from(part, 'base64'))
      const decipher = crypto.createDecipheriv('aes-256-gcm', cipherKey(), iv, { authTagLength: 16 })
      decipher.setAAD(boundTo(student._id, student.passwordHash)).setAuthTag(tag)
      return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
    } catch {
      return null // altered, or SESSION_SECRET has changed
    }
  }
  return currentNumberPassword(student)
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
