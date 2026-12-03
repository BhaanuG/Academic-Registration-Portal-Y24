import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { getPortalUser, PORTAL_SESSION_COOKIE } from '@/lib/portal-auth'
import { findStudentById } from '@/portal/services/studentData'
import { verifyStudentCredential, verifyAdminCredential, getAdminId } from '@/portal/services/authService'

const error = (message, status = 400) => NextResponse.json({ ok: false, message }, { status })

const dobOverrides = globalThis.__klefStudentDobOverrides || (globalThis.__klefStudentDobOverrides = new Map())
const portalStore = globalThis.__klefPortalStore || (globalThis.__klefPortalStore = new Map())

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const checkDob = searchParams.get('checkDob')
  if (checkDob) {
    return NextResponse.json({ ok: true, dateOfBirth: dobOverrides.get(checkDob) || null })
  }
  const checkCred = searchParams.get('checkCred')
  if (checkCred) {
    return NextResponse.json({ ok: true, cred: portalStore.get(`klef-admin-cred-${checkCred}`) || null })
  }
  const user = await getPortalUser()
  if (searchParams.get('syncStore') === '1') {
    const safeEntries = {}
    for (const [k, v] of portalStore.entries()) {
      if ((k.startsWith('klef-admin-cred-') || k === 'klef-student-passwords') && user?.role !== 'admin') continue
      safeEntries[k] = v
    }
    return NextResponse.json({ ok: true, entries: safeEntries })
  }
  if (!user) return error('Not signed in.', 401)
  return NextResponse.json({ ok: true, user })
}

export async function PUT(request) {
  const user = await getPortalUser()
  if (!user) return error('Sign in required.', 401)
  const body = await request.json().catch(() => null)
  const key = typeof body?.key === 'string' ? body.key : ''
  if (!key) return error('Missing key.')
  if (key.startsWith('klef-admin-') && !key.startsWith('klef-admin-cred-') && user.role !== 'admin') {
    return error('Administrator access required.', 403)
  }
  if (body.value === undefined || body.value === null) {
    portalStore.delete(key)
  } else {
    portalStore.set(key, body.value)
    if (key === 'klef-student-passwords' && user.role === 'student') {
      dobOverrides.delete(user.username)
    }
    if (key.startsWith('klef-admin-cred-') && body.value) {
      dobOverrides.delete(key.replace('klef-admin-cred-', ''))
    }
  }
  return NextResponse.json({ ok: true })
}

export async function PATCH(request) {
  const user = await getPortalUser()
  if (!user || user.role !== 'admin') {
    return error('Administrator access required.', 403)
  }
  const body = await request.json().catch(() => null)
  const studentId = typeof body?.studentId === 'string' ? body.studentId.trim() : ''
  const dateOfBirth = typeof body?.dateOfBirth === 'string' ? body.dateOfBirth.trim() : ''
  if (!studentId || !dateOfBirth) return error('Missing studentId or dateOfBirth.')
  dobOverrides.set(studentId, dateOfBirth)
  portalStore.delete(`klef-admin-cred-${studentId}`)
  const pwMap = portalStore.get('klef-student-passwords')
  if (pwMap && typeof pwMap === 'object' && studentId in pwMap) {
    const nextMap = { ...pwMap }
    delete nextMap[studentId]
    portalStore.set('klef-student-passwords', nextMap)
  }
  return NextResponse.json({ ok: true, studentId, dateOfBirth })
}

export async function POST(request) {
  const body = await request.json().catch(() => null)
  const username = typeof body?.username === 'string' ? body.username.trim() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (!/^\d{10}$/.test(username) || !password) return error('Enter a valid 10-digit ID and credential.')

  if (username === getAdminId()) {
    const isValid = await verifyAdminCredential(password)
    if (isValid) {
      const cookieStore = await cookies()
      cookieStore.set(PORTAL_SESSION_COOKIE, `admin-session-${username}`, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 8,
      })
      return NextResponse.json({
        ok: true,
        user: {
          id: `admin-${username}`,
          username: username,
          name: 'G. Bhaanu Sai',
          role: 'admin',
        },
      })
    }
    return error('The administrator credential entered is incorrect.', 401)
  }

  // Student authentication via secure hash verification
  const student = findStudentById(username)
  if (!student) {
    return error('Student record not found.', 404)
  }

  const isValidStudent = await verifyStudentCredential(username, password)
  if (!isValidStudent) {
    return error('Incorrect password or date of birth.', 401)
  }

  const cookieStore = await cookies()
  cookieStore.set(PORTAL_SESSION_COOKIE, `student-session-${username}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 8,
  })

  return NextResponse.json({
    ok: true,
    user: {
      id: `student-${username}`,
      username: username,
      name: student.name,
      role: 'student',
      cluster: student.cluster,
      department: student.department,
      specialization: student.specialization,
    },
  })
}

export async function DELETE() {
  const cookieStore = await cookies()
  cookieStore.set(PORTAL_SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })
  return NextResponse.json({ ok: true })
}

