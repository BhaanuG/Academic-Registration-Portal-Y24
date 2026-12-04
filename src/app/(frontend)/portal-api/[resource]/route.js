import { isDeepStrictEqual } from 'node:util'
import { getDb, handler, HttpError } from '@/lib/db'
import { loadCatalogue } from '@/lib/catalogue'
import { issueFirstPassword } from '@/lib/passwords'
import { requireAccount } from '@/lib/portal-auth'
import { cleanRegistration, InvalidRecord, parse, toAdminRow } from '@/lib/records'

const RESOURCES = ['students', 'faculty', 'buckets', 'courses', 'admins']

async function adminResource(params) {
  const { resource } = await params
  if (!RESOURCES.includes(resource)) throw new HttpError(404, 'Unknown resource.')
  await requireAccount('admin')
  return resource
}

async function rows(db, resource, docs) {
  if (resource !== 'faculty') return docs.map((d) => toAdminRow[resource](d))
  const courses = await db.collection('courses').find({}, { projection: { name: 1 } }).toArray()
  const names = Object.fromEntries(courses.map((c) => [c._id, c.name]))
  return docs.map((d) => toAdminRow.faculty(d, names))
}

/** Parses the body and checks that everything it refers to exists. */
async function readRecord(request, db, resource) {
  let record
  try {
    record = parse[resource]((await request.json().catch(() => null)) || {})
  } catch (err) {
    throw err instanceof InvalidRecord ? new HttpError(400, err.message) : err
  }
  if (resource === 'courses' && !(await db.collection('buckets').findOne({ _id: record.bucket }))) {
    throw new HttpError(400, `Bucket ${record.bucket} does not exist.`)
  }
  if (resource === 'faculty') {
    const found = await db.collection('courses').distinct('_id', { _id: { $in: record.courses } })
    const missing = record.courses.filter((c) => !found.includes(c))
    if (missing.length) throw new HttpError(400, `Unknown course code: ${missing.join(', ')}.`)
  }
  return { ...record, updatedAt: new Date() }
}

export const GET = handler(async (_request, { params }) => {
  const { resource } = await params
  if (resource === 'registrations') {
    await requireAccount('admin')
    return { docs: await (await getDb()).collection('registrations').find().sort({ _id: 1 }).toArray() }
  }
  await adminResource(params)
  const db = await getDb()
  const docs = await db.collection(resource).find().sort({ sortOrder: 1, _id: 1 }).toArray()
  return { docs: await rows(db, resource, docs) }
})

export const POST = handler(async (request, { params }) => {
  const resource = await adminResource(params)
  const db = await getDb()
  const record = await readRecord(request, db, resource)
  let firstPassword
  if (resource === 'students' || resource === 'admins') {
    // Both kinds of account sign in with the same form, so an ID can only be one of them.
    if (await db.collection(resource === 'students' ? 'admins' : 'students').findOne({ _id: record._id })) {
      throw new HttpError(409, `${record._id} already exists.`)
    }
    const issued = await issueFirstPassword(record.mobileNumber) // admins have no number here: always random
    firstPassword = issued.password
    Object.assign(record, issued.fields, resource === 'students' && { department: 'CSE-2', year: '3rd Year' })
  }
  if (resource === 'courses') record.sortOrder = 1000 // after the migrated courses
  try {
    await db.collection(resource).insertOne(record)
  } catch (err) {
    if (err.code === 11000) throw new HttpError(409, `${record._id} already exists.`)
    throw err
  }
  return { doc: (await rows(db, resource, [record]))[0], firstPassword }
})

export const PUT = handler(async (request, { params }) => {
  const { resource } = await params
  if (resource === 'registration') return saveRegistration(request)

  await adminResource(params)
  const db = await getDb()
  const { _id, ...fields } = await readRecord(request, db, resource)
  if (_id !== new URL(request.url).searchParams.get('id')) {
    throw new HttpError(400, 'IDs and codes cannot be changed. Create a new record instead.')
  }
  const doc = await db.collection(resource).findOneAndUpdate({ _id }, { $set: fields }, { returnDocument: 'after' })
  if (!doc) throw new HttpError(404, 'Record not found. It may have been deleted.')
  return { doc: (await rows(db, resource, [doc]))[0] }
})

/**
 * Bulk import: adds or updates many records. Each one holds only the fields to set; the rest keep
 * their stored value. Any problem rejects the whole request. `dryRun` checks and counts only.
 */
export const PATCH = handler(async (request, { params }) => {
  const resource = await adminResource(params)
  if (resource === 'admins') throw new HttpError(404, 'Unknown resource.')
  const { records, dryRun } = (await request.json().catch(() => null)) || {}
  if (!Array.isArray(records) || !records.length || records.length > 5000) {
    throw new HttpError(400, 'Import between 1 and 5000 rows at a time.')
  }
  const db = await getDb()
  const idField = { students: 'username', faculty: 'employeeId', buckets: 'code', courses: 'courseCode' }[resource]
  const ids = records.map((r) => String(r?.record?.[idField] ?? ''))
  const [stored, adminIds, bucketIds, courseIds] = await Promise.all([
    db.collection(resource).find({ _id: { $in: ids } }).toArray(),
    db.collection('admins').distinct('_id'),
    db.collection('buckets').distinct('_id'),
    db.collection('courses').distinct('_id'),
  ])
  const existing = new Map(stored.map((doc) => [doc._id, doc]))
  const seen = new Set()
  const problems = []
  const changes = []
  for (const { row, record: given } of records.map((r) => r || {})) {
    try {
      const doc = existing.get(given?.[idField])
      const before = doc ? toAdminRow[resource](doc) : {}
      const merged = { ...before, ...given, counselor: { ...before.counselor, ...given?.counselor } }
      const { _id, ...fields } = parse[resource](merged)
      if (seen.has(_id)) throw new InvalidRecord(`${_id} is in the file twice.`)
      seen.add(_id)
      if (resource === 'courses' && !bucketIds.includes(fields.bucket)) throw new InvalidRecord(`Bucket ${fields.bucket} does not exist.`)
      const missing = resource === 'faculty' ? fields.courses.filter((c) => !courseIds.includes(c)) : []
      if (missing.length) throw new InvalidRecord(`Unknown course code: ${missing.join(', ')}.`)
      if (resource === 'students' && !doc) {
        if (adminIds.includes(_id)) throw new InvalidRecord(`${_id} is an administrator.`)
        // It becomes the first password; without it nobody would know the password.
        if (fields.mobileNumber.replace(/\D/g, '').length < 10) throw new InvalidRecord('A new student needs a 10-digit mobile number.')
      }
      if (!doc || Object.keys(fields).some((k) => !isDeepStrictEqual(fields[k], doc[k]))) changes.push({ _id, fields, isNew: !doc })
    } catch (err) {
      if (!(err instanceof InvalidRecord)) throw err
      problems.push(`Row ${Number(row) || '?'}: ${err.message}`)
    }
  }
  if (problems.length) {
    const more = problems.length > 10 ? `\n…and ${problems.length - 10} more.` : ''
    throw new HttpError(400, `Nothing was imported. Fix these rows and try again:\n${problems.slice(0, 10).join('\n')}${more}`)
  }
  if (!dryRun && changes.length) {
    const updatedAt = new Date()
    const operations = await Promise.all(
      changes.map(async ({ _id, fields, isNew }) => {
        if (!isNew) return { updateOne: { filter: { _id }, update: { $set: { ...fields, updatedAt } } } }
        const document = { _id, ...fields, updatedAt }
        if (resource === 'students') {
          Object.assign(document, (await issueFirstPassword(fields.mobileNumber)).fields, { department: 'CSE-2', year: '3rd Year' })
        }
        if (resource === 'courses') document.sortOrder = 1000
        return { insertOne: { document } }
      }),
    )
    await db.collection(resource).bulkWrite(operations, { ordered: false })
  }
  const created = changes.filter((c) => c.isNew).length
  return { created, updated: changes.length - created, unchanged: records.length - changes.length }
})

export const DELETE = handler(async (request, { params }) => {
  const resource = await adminResource(params)
  const id = new URL(request.url).searchParams.get('id') || ''
  // Also means the last admin can never be removed.
  if (resource === 'admins' && (await requireAccount('admin'))._id === id) {
    throw new HttpError(400, 'You cannot delete the account you are signed in with.')
  }
  const db = await getDb()
  if (resource === 'buckets' && (await db.collection('courses').findOne({ bucket: id }))) {
    throw new HttpError(409, 'Move or delete the courses in this bucket first.')
  }
  const { deletedCount } = await db.collection(resource).deleteOne({ _id: id })
  if (!deletedCount) throw new HttpError(404, 'Record not found. It may have been deleted.')
  if (resource === 'students') await db.collection('registrations').deleteOne({ _id: id })
  return {}
})

/** A student saves their own registration; nobody else's document is touched. */
async function saveRegistration(request) {
  const account = await requireAccount('student')
  const body = await request.json().catch(() => null)
  // A tab left open by another student would otherwise save into this account.
  if (body?.studentId !== account._id) {
    throw new HttpError(403, 'You are signed in as a different student. Please sign in again.')
  }
  // Types are checked because these values go into the query below.
  const { writer, seq, base } = body
  const isWriter = (v) => typeof v === 'string' && v.length > 0 && v.length <= 64
  const isVersion = (v) => isWriter(v?.writer) && Number.isSafeInteger(v.seq)
  const neverSaved = base?.writer === null && base.seq === null
  if (!isVersion({ writer, seq }) || !(neverSaved || isVersion(base))) {
    throw new HttpError(400, 'Please reload the page and try again.')
  }

  const db = await getDb()
  const registrations = db.collection('registrations')
  const [catalogue, saved] = await Promise.all([
    loadCatalogue(db, { withHidden: true }),
    registrations.findOne({ _id: account._id }),
  ])
  const registration = cleanRegistration(body, catalogue, saved || {})
  const route = typeof body.lastRoute === 'string' ? body.lastRoute.slice(0, 300) : ''
  registration.lastRoute = route.startsWith(`/KLEF/3-2/${account._id}/`) ? route : null

  // Moving between pages saves only the route. It must not create a new version, or a page
  // opened a moment earlier would look out of date.
  const { lastRoute, ...choices } = registration
  const savedChoices = { selections: saved?.selections || {}, preferences: saved?.preferences || {} }
  if (JSON.stringify(choices) === JSON.stringify(savedChoices)) {
    await registrations.updateOne({ _id: account._id }, { $set: { lastRoute }, $setOnInsert: choices }, { upsert: true })
    return { registration }
  }

  // Replace only the version this page loaded, or an earlier save by this same page.
  // Otherwise the upsert collides with the existing _id, which means another tab or
  // device saved in between. The retry covers two first saves racing each other.
  for (const lastTry of [false, true]) {
    try {
      await registrations.updateOne(
        {
          _id: account._id,
          $or: [{ writer: base.writer, seq: base.seq }, { writer, seq: { $lte: seq } }],
        },
        { $set: { ...registration, writer, seq, updatedAt: new Date() } },
        { upsert: true },
      )
      return { registration }
    } catch (err) {
      if (err.code !== 11000) throw err
      if (lastTry) {
        throw new HttpError(409, 'Your registration was changed in another tab or device. Reload this page to continue from there.')
      }
    }
  }
}
