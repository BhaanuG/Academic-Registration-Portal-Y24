import { createClient } from '@libsql/client'
import { NextResponse } from 'next/server'
import { getPortalUser } from '@/lib/portal-auth'

const allowedResources = new Set(['students', 'faculty', 'buckets', 'courses', 'preferences'])

function responseError(message, status = 400) {
  return NextResponse.json({ ok: false, message }, { status })
}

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

export async function GET(_request, { params }) {
  const { resource } = await params
  if (!allowedResources.has(resource)) return responseError('Unknown resource.', 404)
  const user = await getPortalUser()
  if (!user) return responseError('Sign in required.', 401)

  const client = getTursoClient()
  if (!client) return responseError('Database not configured.', 500)

  if (resource === 'students') {
    const res = user.role === 'admin'
      ? await client.execute('SELECT * FROM students')
      : await client.execute({ sql: 'SELECT * FROM students WHERE username = ?', args: [user.username] })

    const docs = res.rows.map((r) => ({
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
    return NextResponse.json({ ok: true, docs })
  }

  if (resource === 'faculty') {
    const res = await client.execute('SELECT * FROM faculty')
    const docs = res.rows.map((r) => ({
      id: r.id,
      employeeId: r.id,
      facultyName: r.name,
      designation: r.designation,
      department: r.department,
      section: r.section,
      component: (() => { try { return JSON.parse(String(r.components_json || '[]')) } catch { return [] } })(),
      subjects: (() => { try { return JSON.parse(String(r.subjects_json || '[]')) } catch { return [] } })(),
    }))
    return NextResponse.json(
      { ok: true, docs },
      { headers: { 'Cache-Control': 'private, max-age=60' } }
    )
  }

  if (resource === 'buckets' || resource === 'courses') {
    const res = await client.execute('SELECT * FROM buckets')
    const docs = res.rows.map((r) => ({
      id: r.id,
      short: r.short,
      title: r.title,
      subjects: (() => { try { return JSON.parse(String(r.subjects_json || '[]')) } catch { return [] } })(),
    }))
    return NextResponse.json(
      { ok: true, docs },
      { headers: { 'Cache-Control': 'private, max-age=60' } }
    )
  }

  return NextResponse.json({ ok: true, docs: [] })
}
