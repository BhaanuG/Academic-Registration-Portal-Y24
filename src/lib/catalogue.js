import { toCatalogue } from './records'

/** What students may choose, and the same including hidden entries (to judge saved choices). */
export async function loadCatalogue(db) {
  const bySortOrder = { sort: { sortOrder: 1, _id: 1 } }
  const [buckets, courses, faculty] = await Promise.all([
    db.collection('buckets').find({}, bySortOrder).toArray(),
    db.collection('courses').find({}, bySortOrder).toArray(),
    db.collection('faculty').find({}, { sort: { _id: 1 } }).toArray(),
  ])
  const docs = { buckets, courses, faculty }
  return { visible: toCatalogue(docs), everything: toCatalogue(docs, { withHidden: true }) }
}
