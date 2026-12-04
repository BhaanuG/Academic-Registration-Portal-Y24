// Gives an admin a new one-time password (students are reset from the admin screens).
//   node --env-file=.env scripts/reset-admin.mjs <admin id>
import { MongoClient } from 'mongodb'
import { issueOneTimePassword } from '../src/lib/passwords.js'

const mongo = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
try {
  const { password, fields } = await issueOneTimePassword()
  const { matchedCount } = await mongo
    .db(process.env.MONGODB_DB || 'academic_registration')
    .collection('admins')
    .updateOne({ _id: String(process.argv[2]) }, { $set: fields })
  console.log(matchedCount ? `One-time password: ${password}` : 'No admin with that ID.')
} finally {
  await mongo.close()
}
