import { isDeepStrictEqual } from 'node:util'
import { getDb, handler, HttpError } from '@/lib/db'
import { loadCatalogue } from '@/lib/catalogue'
import { issueFirstPassword, passwordForNewNumber, readStudentPassword } from '@/lib/passwords'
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

export const GET = handler(async (request, { params }) => {
  const { resource } = await params
  if (resource === 'registrations') {
    await requireAccount('admin')
    return { docs: await (await getDb()).collection('registrations').find().sort({ _id: 1 }).toArray() }
  }
  if (resource === 'imports') {
    await requireAccount('admin')
    return { docs: await (await getDb()).collection('imports').find().sort({ at: -1 }).limit(50).toArray() }
  }
  if (resource === 'admins') {
    // Open admin pages ask for this list every minute, which is also how we know who is online.
    const account = await requireAccount('admin')
    const admins = (await getDb()).collection('admins')
    await admins.updateOne({ _id: account._id }, { $set: { lastActiveAt: new Date() } })
    return { docs: (await admins.find().sort({ _id: 1 }).toArray()).map(toAdminRow.admins) }
  }
  const studentId = resource === 'students' && new URL(request.url).searchParams.get('id')
  if (studentId) {
    const account = await requireAccount('admin')
    const db = await getDb()
    const student = await db.collection('students').findOne({ _id: studentId })
    if (!student) throw new HttpError(404, 'Student record not found.')
    // Who looked at whose password, and when. Written first, so it cannot be skipped.
    await db.collection('password_views').insertOne({ studentId, adminId: account._id, adminName: account.name, at: new Date() })
    return { password: await readStudentPassword(student) }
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
  const before = await db.collection(resource).findOneAndUpdate({ _id }, { $set: fields }, { returnDocument: 'before' })
  if (!before) throw new HttpError(404, 'Record not found. It may have been deleted.')
  let firstPassword
  const renewed = resource === 'students' && (await passwordForNewNumber(before, fields.mobileNumber))
  if (renewed) {
    const { matchedCount } = await db.collection('students').updateOne(renewed.update.filter, renewed.update.update)
    if (matchedCount) firstPassword = renewed.password
  }
  return { doc: (await rows(db, resource, [{ ...before, ...fields }]))[0], firstPassword }
})

const IMPORT_ID = { students: 'username', faculty: 'employeeId', buckets: 'code', courses: 'courseCode' }
const isText = (value, max) => typeof value === 'string' && value.length > 0 && value.length <= max

/**
 * Bulk import, in up to three kinds of request for one file:
 *   { records, replace, dryRun: true }  checks the whole file and reports what would happen
 *   { records, log }                    saves a part of it: a known ID is overwritten, a new one added
 *   { keep, expected, log }             "replace the whole list": deletes every record not in `keep`
 * A record holds only the fields to set; the others keep their stored value.
 */
export const PATCH = handler(async (request, { params }) => {
  const { resource } = await params
  const idField = Object.hasOwn(IMPORT_ID, resource) && IMPORT_ID[resource]
  if (!idField) throw new HttpError(404, 'Unknown resource.')
  const account = await requireAccount('admin')
  const body = (await request.json().catch(() => null)) || {}
  const { log, dryRun } = body
  if (!dryRun && !(isText(log?.id, 64) && isText(log.file, 200) && Number.isSafeInteger(log.total))) {
    throw new HttpError(400, 'The import details are missing.')
  }
  const db = await getDb()
  const list = db.collection(resource)
  const saveLog = (counts) =>
    db.collection('imports').updateOne(
      { _id: log.id, adminId: account._id },
      { $setOnInsert: { adminName: account.name, resource, file: log.file, total: log.total, at: new Date() }, $inc: counts },
      { upsert: true },
    )

  /** Records that are not in the file, or an error if they cannot go. */
  const findExtra = async (ids) => {
    const extra = (await list.distinct('_id')).filter((_id) => !ids.has(_id))
    const used = resource === 'buckets' ? await db.collection('courses').distinct('bucket', { bucket: { $in: extra } }) : []
    if (used.length) throw new HttpError(400, `These buckets are not in the file but still have courses: ${used.join(', ')}. Move or delete those courses first.`)
    return extra
  }

  if (body.keep) {
    if (!Array.isArray(body.keep) || !body.keep.length || !body.keep.every((v) => isText(v, 20))) throw new HttpError(400, 'Nothing to keep.')
    const extra = await findExtra(new Set(body.keep))
    if (extra.length !== body.expected) throw new HttpError(409, 'The list changed while importing, so nothing was deleted. Import the file again.')
    await list.deleteMany({ _id: { $in: extra } })
    if (resource === 'students') await db.collection('registrations').deleteMany({ _id: { $in: extra } })
    await saveLog({ removed: extra.length })
    return { removed: extra.length }
  }

  const { records } = body
  if (!Array.isArray(records) || !records.length || records.length > 5000) {
    throw new HttpError(400, 'Import between 1 and 5000 rows at a time.')
  }
  const [stored, adminIds, bucketIds, courseIds] = await Promise.all([
    list.find().toArray(),
    db.collection('admins').distinct('_id'),
    db.collection('buckets').distinct('_id'),
    db.collection('courses').distinct('_id'),
  ])
  // "24cs101" and "24CS101" are the same record, so they never become two.
  const existing = new Map(stored.map((doc) => [doc._id.toLowerCase(), doc]))
  const firstRow = new Map()
  const problems = []
  const changes = []
  for (const { row, record: given } of records.map((r) => r || {})) {
    const givenId = typeof given?.[idField] === 'string' ? given[idField].trim() : ''
    try {
      const doc = existing.get(givenId.toLowerCase())
      const before = doc ? toAdminRow[resource](doc) : {}
      const merged = { ...before, ...given, [idField]: doc?._id ?? givenId, counselor: { ...before.counselor, ...given?.counselor } }
      const { _id, ...fields } = parse[resource](merged)
      const key = _id.toLowerCase()
      if (firstRow.has(key)) throw new InvalidRecord(`Duplicate: ${_id} is already in row ${firstRow.get(key)}. Keep only one of them.`)
      firstRow.set(key, row)
      if (resource === 'courses' && !bucketIds.includes(fields.bucket)) throw new InvalidRecord(`Bucket ${fields.bucket} does not exist.`)
      const missing = resource === 'faculty' ? fields.courses.filter((c) => !courseIds.includes(c)) : []
      if (missing.length) throw new InvalidRecord(`Unknown course code: ${missing.join(', ')}.`)
      if (resource === 'students' && !doc) {
        if (adminIds.includes(_id)) throw new InvalidRecord(`${_id} is an administrator.`)
        // It becomes the first password; without it nobody would know the password.
        if (fields.mobileNumber.replace(/\D/g, '').length < 10) throw new InvalidRecord('A new student needs a 10-digit mobile number.')
      }
      if (!doc || Object.keys(fields).some((k) => !isDeepStrictEqual(fields[k], doc[k]))) changes.push({ _id, fields, doc })
    } catch (err) {
      if (!(err instanceof InvalidRecord)) throw err
      problems.push({ row: Number(row) || null, id: givenId.slice(0, 40), message: err.message })
    }
  }
  if (problems.length && dryRun) return { problems }
  if (problems.length) throw new HttpError(400, `Row ${problems[0].row}: ${problems[0].message}`)

  const created = changes.filter((c) => !c.doc).length
  const counts = { created, updated: changes.length - created, unchanged: records.length - changes.length }
  if (dryRun) {
    const ids = new Set([...firstRow.keys()].map((key) => existing.get(key)?._id).filter(Boolean))
    const extra = body.replace ? await findExtra(ids) : []
    const newNumbers = changes.filter((c) => resource === 'students' && c.doc && c.doc.mobileNumber !== c.fields.mobileNumber).length
    return { problems, ...counts, newNumbers, removed: extra.length, removedSample: extra.slice(0, 5) }
  }

  const updatedAt = new Date()
  const operations = await Promise.all(
    changes.map(async ({ _id, fields, doc }) => {
      if (doc) {
        const renewed = resource === 'students' && (await passwordForNewNumber(doc, fields.mobileNumber))
        return [
          { updateOne: { filter: { _id }, update: { $set: { ...fields, updatedAt } } } },
          ...(renewed ? [{ updateOne: renewed.update }] : []),
        ]
      }
      const document = { _id, ...fields, updatedAt }
      if (resource === 'students') {
        Object.assign(document, (await issueFirstPassword(fields.mobileNumber)).fields, { department: 'CSE-2', year: '3rd Year' })
      }
      if (resource === 'courses') document.sortOrder = 1000
      return [{ insertOne: { document } }]
    }),
  )
  if (operations.length) await list.bulkWrite(operations.flat(), { ordered: false })
  await saveLog({ ...counts, rows: records.length })
  // The IDs as stored, for the `keep` request that may follow.
  return { ...counts, ids: [...firstRow.keys()].map((key) => existing.get(key)?._id ?? changes.find((c) => c._id.toLowerCase() === key)._id) }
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
  const [{ everything }, saved] = await Promise.all([
    loadCatalogue(db),
    registrations.findOne({ _id: account._id }),
  ])
  const registration = cleanRegistration(body, everything, saved || {})
  const route = typeof body.lastRoute === 'string' ? body.lastRoute.slice(0, 300) : ''
  registration.lastRoute = route.startsWith(`/3-2/${account._id}/`) ? route : null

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
