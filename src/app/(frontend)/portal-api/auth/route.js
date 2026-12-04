import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { createClient } from '@libsql/client'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { getPortalUser, PORTAL_SESSION_COOKIE, signSessionToken } from '@/lib/portal-auth'

function sha256(str) {
  return crypto.createHash('sha256').update(String(str)).digest('hex')
}

const error = (message, status = 400) => NextResponse.json({ ok: false, message }, { status })

const dobOverrides = globalThis.__klefStudentDobOverrides || (globalThis.__klefStudentDobOverrides = new Map())
const portalStore = globalThis.__klefPortalStore || (globalThis.__klefPortalStore = new Map())

const STORE_FILE = path.join(process.cwd(), '.portal-store.json')

function getTursoClient() {
  if (!process.env.TURSO_DATABASE_URL) return null
  if (!globalThis.__klefTursoClient) {
    globalThis.__klefTursoClient = createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
    })
  }
  return globalThis.__klefTursoClient
}

async function ensureTursoSchema(client) {
  if (globalThis.__klefTursoSchemaReady) return
  await client.execute('CREATE TABLE IF NOT EXISTS portal_kv (key TEXT PRIMARY KEY, value TEXT)')
  await client.execute('CREATE TABLE IF NOT EXISTS dob_overrides (student_id TEXT PRIMARY KEY, date_of_birth TEXT)')
  await client.execute('CREATE TABLE IF NOT EXISTS admins (username TEXT PRIMARY KEY, password_hash TEXT)')
  globalThis.__klefTursoSchemaReady = true
}

async function loadPersistedStore() {
  const client = getTursoClient()
  if (client) {
    try {
      await ensureTursoSchema(client)
      const [kvRes, dobRes] = await Promise.all([
        client.execute('SELECT key, value FROM portal_kv'),
        client.execute('SELECT student_id, date_of_birth FROM dob_overrides'),
      ])
      portalStore.clear()
      for (const row of kvRes.rows) {
        try {
          portalStore.set(String(row.key), JSON.parse(String(row.value)))
        } catch {}
      }
      dobOverrides.clear()
      for (const row of dobRes.rows) {
        dobOverrides.set(String(row.student_id), String(row.date_of_birth))
      }
      return
    } catch {}
  }
  if (globalThis.__klefStoreLoaded) return
  globalThis.__klefStoreLoaded = true
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'))
      if (raw?.dobOverrides) {
        Object.entries(raw.dobOverrides).forEach(([k, v]) => dobOverrides.set(k, v))
      }
      if (raw?.portalStore) {
        Object.entries(raw.portalStore).forEach(([k, v]) => portalStore.set(k, v))
      }
    }
  } catch {}
}

async function savePersistedStore() {
  const client = getTursoClient()
  if (client) {
    try {
      await ensureTursoSchema(client)
      const stmts = [
        'DELETE FROM portal_kv',
        'DELETE FROM dob_overrides',
        ...Array.from(portalStore.entries()).map(([k, v]) => ({
          sql: 'INSERT INTO portal_kv (key, value) VALUES (?, ?)',
          args: [k, JSON.stringify(v)],
        })),
        ...Array.from(dobOverrides.entries()).map(([k, v]) => ({
          sql: 'INSERT INTO dob_overrides (student_id, date_of_birth) VALUES (?, ?)',
          args: [k, v],
        })),
      ]
      await client.batch(stmts, 'write')
      return
    } catch {}
  }
  try {
    fs.writeFileSync(
      STORE_FILE,
      JSON.stringify({
        dobOverrides: Object.fromEntries(dobOverrides.entries()),
        portalStore: Object.fromEntries(portalStore.entries()),
      }),
      'utf8'
    )
  } catch {}
}

export async function GET(request) {
  await loadPersistedStore()
  const { searchParams } = new URL(request.url)
  const checkId = searchParams.get('checkId')
  if (checkId && /^\d{10}$/.test(checkId)) {
    const client = getTursoClient()
    if (client) {
      const aRes = await client.execute({ sql: 'SELECT 1 FROM admins WHERE username = ?', args: [checkId] })
      if (aRes.rows.length > 0) return NextResponse.json({ ok: true, role: 'admin' })
      const sRes = await client.execute({ sql: 'SELECT 1 FROM students WHERE username = ?', args: [checkId] })
      if (sRes.rows.length > 0) return NextResponse.json({ ok: true, role: 'student' })
    }
    return NextResponse.json({ ok: true, role: null })
  }
  const checkDob = searchParams.get('checkDob')
  if (checkDob) {
    return NextResponse.json({ ok: true, dateOfBirth: dobOverrides.get(checkDob) || null })
  }
  const user = await getPortalUser()
  const checkCred = searchParams.get('checkCred')
  if (checkCred) {
    if (user?.role !== 'admin') return error('Administrator access required.', 403)
    return NextResponse.json({ ok: true, cred: portalStore.get(`klef-admin-cred-${checkCred}`) || null })
  }
  if (searchParams.get('syncStore') === '1') {
    const safeEntries = {}
    for (const [k, v] of portalStore.entries()) {
      if ((k.startsWith('klef-admin-cred-') || k === 'klef-student-passwords') && user?.role !== 'admin') continue
      safeEntries[k] = v
    }
    return NextResponse.json({ ok: true, entries: safeEntries })
  }
  if (!user) return error('Not signed in.', 401)
  if (searchParams.get('bootstrap') === '1') {
    const client = getTursoClient()
    if (!client) return error('Database not configured.', 500)
    const [sRes, fRes, bRes] = await Promise.all([
      user.role === 'admin'
        ? client.execute('SELECT * FROM students')
        : client.execute({ sql: 'SELECT * FROM students WHERE username = ?', args: [user.username] }),
      client.execute('SELECT * FROM faculty'),
      client.execute('SELECT * FROM buckets'),
    ])
    const students = sRes.rows.map((r) => ({
      id: `student-${r.username}`,
      username: r.username,
      name: r.name,
      department: r.department,
      specialization: r.specialization,
      cluster: r.cluster,
      batch: r.batch,
      year: r.year,
      gender: r.gender,
      dateOfBirth: r.date_of_birth,
      residencyStatus: r.residency_status,
      parentName: r.parent_name,
      parentPhoneNumber: r.parent_phone,
      universityEmail: r.university_email,
      mobileNumber: r.mobile_number,
      passwordHash: r.password_hash,
      counselor: (() => { try { return JSON.parse(String(r.counselor_json || '{}')) } catch { return {} } })(),
    }))
    const faculty = fRes.rows.map((r) => ({
      id: r.id,
      employeeId: r.id,
      facultyName: r.name,
      designation: r.designation,
      department: r.department,
      section: r.section,
      component: (() => { try { return JSON.parse(String(r.components_json || '[]')) } catch { return [] } })(),
      subjects: (() => { try { return JSON.parse(String(r.subjects_json || '[]')) } catch { return [] } })(),
    }))
    const buckets = bRes.rows.map((r) => ({
      id: r.id,
      short: r.short,
      title: r.title,
      subjects: (() => { try { return JSON.parse(String(r.subjects_json || '[]')) } catch { return [] } })(),
    }))
    return NextResponse.json({ ok: true, students, faculty, buckets })
  }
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
    if (key.startsWith('klef-admin-cred-') && body.value) {
      dobOverrides.delete(key.replace('klef-admin-cred-', ''))
    }
  }
  await savePersistedStore()
  return NextResponse.json({ ok: true })
}

export async function PATCH(request) {
  const body = await request.json().catch(() => null)
  if (body?.action === 'changeAdminPassword') {
    const user = await getPortalUser()
    if (!user || user.role !== 'admin') return error('Administrator access required.', 403)
    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : ''
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : ''
    if (!currentPassword || newPassword.length < 8) {
      return error('Current password and a new password (min 8 chars) are required.')
    }
    const client = getTursoClient()
    if (!client) return error('Turso database is not configured.', 500)
    await ensureTursoSchema(client)
    const adminRes = await client.execute({
      sql: 'SELECT password_hash FROM admins WHERE username = ?',
      args: [user.username],
    })
    const existingHash = adminRes.rows.length > 0 ? String(adminRes.rows[0].password_hash) : (process.env.ADMIN_PASSWORD_HASH || '')
    if (!existingHash || (await sha256(currentPassword)) !== existingHash) {
      return error('Current password entered is incorrect.', 401)
    }
    const newHash = await sha256(newPassword)
    await client.execute({
      sql: 'INSERT OR REPLACE INTO admins (username, password_hash) VALUES (?, ?)',
      args: [user.username, newHash],
    })
    return NextResponse.json({ ok: true })
  }

  const user = await getPortalUser()
  if (!user || user.role !== 'admin') return error('Administrator access required.', 403)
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
  await savePersistedStore()
  return NextResponse.json({ ok: true, studentId, dateOfBirth })
}

const loginAttempts = globalThis.__klefLoginAttempts || (globalThis.__klefLoginAttempts = new Map())

export async function POST(request) {
  const body = await request.json().catch(() => null)
  const username = typeof body?.username === 'string' ? body.username.trim() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (!/^\d{10}$/.test(username) || !password) return error('Enter a valid 10-digit ID and credential.')

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  const rateKey = `${ip}:${username}`
  const now = Date.now()
  const entry = loginAttempts.get(rateKey)
  if (entry && now - entry.firstAt < 5 * 60 * 1000 && entry.count >= 10) {
    return error('Too many login attempts. Try again in 5 minutes.', 429)
  }

  const client = getTursoClient()
  let adminHashFromSql = null
  if (client) {
    try {
      await ensureTursoSchema(client)
      const adminRes = await client.execute({
        sql: 'SELECT password_hash FROM admins WHERE username = ?',
        args: [username],
      })
      if (adminRes.rows.length > 0) {
        adminHashFromSql = String(adminRes.rows[0].password_hash)
      }
    } catch {}
  }

  const adminUsername = process.env.ADMIN_USERNAME || ''
  const adminPasswordHash = adminHashFromSql || (username === adminUsername ? (process.env.ADMIN_PASSWORD_HASH || '') : '')
  if (adminHashFromSql || (adminUsername && username === adminUsername)) {
    const inputHash = await sha256(password)
    const isValid = Boolean(adminPasswordHash) && inputHash === adminPasswordHash
    if (isValid) {
      const cookieStore = await cookies()
      cookieStore.set(PORTAL_SESSION_COOKIE, signSessionToken(`admin-session-${username}`), {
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
    const prev = loginAttempts.get(rateKey)
    loginAttempts.set(rateKey, prev && now - prev.firstAt < 5 * 60 * 1000 ? { firstAt: prev.firstAt, count: prev.count + 1 } : { firstAt: now, count: 1 })
    return error('The administrator credential entered is incorrect.', 401)
  }

  // Student authentication via Turso SQL
  if (!globalThis.__klefStoreLoaded) {
    await loadPersistedStore()
    globalThis.__klefStoreLoaded = true
  }
  let student = null
  if (client) {
    try {
      const sRes = await client.execute({ sql: 'SELECT * FROM students WHERE username = ?', args: [username] })
      if (sRes.rows.length > 0) student = sRes.rows[0]
    } catch {}
  }
  if (!student) {
    return error('Student record not found.', 404)
  }

  const inputHash = await sha256(password)
  const pwMap = portalStore.get('klef-student-passwords')
  const customHash = pwMap && typeof pwMap === 'object' ? pwMap[username] : null
  const overrideDob = dobOverrides.get(username)
  let isValidStudent = false
  if (overrideDob) {
    isValidStudent = inputHash === (await sha256(String(overrideDob)))
  } else if (customHash) {
    isValidStudent = inputHash === String(customHash)
  } else if (student.password_hash) {
    isValidStudent = inputHash === String(student.password_hash)
  } else {
    isValidStudent = inputHash === (await sha256(String(student.date_of_birth || '2007-01-01')))
  }
  if (!isValidStudent) {
    const prev = loginAttempts.get(rateKey)
    loginAttempts.set(rateKey, prev && now - prev.firstAt < 5 * 60 * 1000 ? { firstAt: prev.firstAt, count: prev.count + 1 } : { firstAt: now, count: 1 })
    return error('Incorrect password or date of birth.', 401)
  }
  loginAttempts.delete(rateKey)

  const cookieStore = await cookies()
  cookieStore.set(PORTAL_SESSION_COOKIE, signSessionToken(`student-session-${username}`), {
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

