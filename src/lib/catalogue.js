import { toCatalogue } from './records'

export async function loadCatalogue(db, options) {
  const bySortOrder = { sort: { sortOrder: 1, _id: 1 } }
  const [buckets, courses, faculty] = await Promise.all([
    db.collection('buckets').find({}, bySortOrder).toArray(),
    db.collection('courses').find({}, bySortOrder).toArray(),
    db.collection('faculty').find({}, { sort: { _id: 1 } }).toArray(),
  ])
  return toCatalogue({ buckets, courses, faculty }, options)
}
