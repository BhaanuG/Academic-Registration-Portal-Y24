import { after } from 'next/server'
import { HttpError } from './db'

const MINUTE = 60 * 1000

/**
 * Counts one request against `key` and refuses it above `max` per window.
 * Kept in the database because serverless instances do not share memory.
 * Returns the counter's id.
 */
export async function hit(db, { key, windowMs = MINUTE, max, message }) {
  const window = Math.floor(Date.now() / windowMs)
  const _id = `${key}|${windowMs}|${window}`
  const { count } = await db.collection('rate_limits').findOneAndUpdate(
    { _id },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * windowMs) } },
    { upsert: true, returnDocument: 'after' },
  )
  if (count > max) throw new HttpError(429, message)
  return _id
}

/** Every signed-in request. Per account, because a whole campus can share one address. */
export const limitAccount = (db, { role, username }) =>
  hit(db, { key: `api|${role}|${username}`, max: 300, message: 'Too many requests. Please wait a minute.' })

/**
 * Sign-in and password checks. Call the returned function once the password proved correct.
 * Counters that do not depend on each other are updated together: every trip to the database counts.
 */
export async function limitPasswordCheck(db, request, username) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  await hit(db, { key: `login|${ip}`, max: 1000, message: 'The portal is busy on this network. Please wait a minute.' })
  // Failures across all accounts: stops one address trying common passwords on everyone.
  const failureCount = hit(db, {
    key: `fail|${ip}`,
    windowMs: 60 * MINUTE,
    max: 300,
    message: 'Too many failed attempts from this network. Try again in an hour.',
  })
  // Per account and network address, so nobody can lock a student out from elsewhere. Someone on
  // the same address still can, slowly, since refused attempts do not reach the daily limit.
  const shortCount = hit(db, {
    key: `fail|${ip}|${username}`,
    windowMs: 5 * MINUTE,
    max: 10,
    message: 'Too many attempts. Try again in 5 minutes.',
  })
  const [failures, short] = await Promise.all([failureCount, shortCount])
  const daily = await hit(db, {
    key: `fail|${ip}|${username}`,
    windowMs: 24 * 60 * MINUTE,
    max: 50,
    message: 'Too many attempts today. Try again tomorrow or contact the administrator.',
  })
  const counters = db.collection('rate_limits')
  // Cleared after the answer is sent, so the student does not wait for it.
  return () =>
    after(() =>
      Promise.all([
        counters.updateOne({ _id: failures }, { $inc: { count: -1 } }),
        counters.deleteMany({ _id: { $in: [short, daily] } }),
      ]),
    )
}
