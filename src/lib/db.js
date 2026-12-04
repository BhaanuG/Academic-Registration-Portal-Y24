import { MongoClient } from 'mongodb'
import { NextResponse } from 'next/server'

// Cached on globalThis so dev hot reloads and warm serverless invocations share one pool.
export async function getDb() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set')
  if (!globalThis.__klefMongo) {
    const client = new MongoClient(process.env.MONGODB_URI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    })
    globalThis.__klefMongo = client
      .connect()
      .then(async () => {
        // The only secondary index: drops expired rate-limit counters.
        await client
          .db(process.env.MONGODB_DB || 'academic_registration')
          .collection('login_attempts')
          .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
        return client
      })
      .catch((err) => {
        globalThis.__klefMongo = null // let the next request retry
        throw err
      })
  }
  const client = await globalThis.__klefMongo
  return client.db(process.env.MONGODB_DB || 'academic_registration')
}

/** An error whose message is safe to show to the user. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

/** Wraps a route handler: HttpError -> JSON error, anything else -> logged 503. */
export function handler(fn) {
  return async (...args) => {
    try {
      return NextResponse.json(
        { ok: true, ...(await fn(...args)) },
        { headers: { 'Cache-Control': 'no-store' } },
      )
    } catch (err) {
      const known = err instanceof HttpError
      if (!known) console.error('[portal-api]', err)
      return NextResponse.json(
        {
          ok: false,
          message: known ? err.message : 'The portal is temporarily unavailable. Please try again.',
        },
        { status: known ? err.status : 503, headers: { 'Cache-Control': 'no-store' } },
      )
    }
  }
}
