import crypto from 'crypto'
import { cookies } from 'next/headers'
import { findStudentById } from '@/portal/services/studentData'

export const PORTAL_SESSION_COOKIE = 'klef_portal_session'

function getSessionSecret() {
  return process.env.SESSION_SECRET || process.env.TURSO_AUTH_TOKEN || 'dev-fallback-secret'
}

export function signSessionToken(payload) {
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('hex')
  return `${payload}.${sig}`
}

function verifySessionToken(token) {
  if (!token || !token.includes('.')) return null
  const idx = token.lastIndexOf('.')
  const payload = token.slice(0, idx)
  const sig = token.slice(idx + 1)
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('hex')
  if (sig.length !== expected.length) return null
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null
  return payload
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

