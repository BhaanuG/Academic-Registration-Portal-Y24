import crypto from 'crypto'
import { cookies } from 'next/headers'
import { findStudentById } from '@/portal/services/studentData'

export const PORTAL_SESSION_COOKIE = 'klef_portal_session'

function getSessionSecret() {
  return process.env.SESSION_SECRET || process.env.TURSO_AUTH_TOKEN || 'dev-fallback-secret'
}

export function signSessionToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  const claims = Buffer.from(JSON.stringify({ sub: payload, iat: now, exp: now + 60 * 60 * 8 })).toString('base64url')
  const signingInput = `${header}.${claims}`
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(signingInput).digest('base64url')
  return `${signingInput}.${sig}`
}

function verifySessionToken(token) {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [header, claims, sig] = parts
  const signingInput = `${header}.${claims}`
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(signingInput).digest('base64url')
  if (sig.length !== expected.length) return null
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null
  try {
    const parsed = JSON.parse(Buffer.from(claims, 'base64url').toString('utf8'))
    if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) return null
    return typeof parsed.sub === 'string' ? parsed.sub : null
  } catch {
    return null
  }
}

export async function getPortalUser() {
  const cookieStore = await cookies()
  const rawToken = cookieStore.get(PORTAL_SESSION_COOKIE)?.value
  const token = verifySessionToken(rawToken)
  if (!token) return null

  if (token.startsWith('admin-session-')) {
    const adminId = token.replace('admin-session-', '')
    return {
      id: `admin-${adminId}`,
      username: adminId,
      name: 'G. Bhaanu Sai',
      role: 'admin',
    }
  }

  if (token.startsWith('student-session-')) {
    const studentId = token.replace('student-session-', '')
    const student = findStudentById(studentId)
    if (student) {
      return {
        id: `student-${student.username}`,
        username: student.username,
        name: student.name,
        role: 'student',
        cluster: student.cluster,
        department: student.department,
        specialization: student.specialization,
      }
    }
    return {
      id: `student-${studentId}`,
      username: studentId,
      name: `Student ${studentId}`,
      role: 'student',
      cluster: 'Cluster 2',
    }
  }

  return null
}

