# Deployment

[← README](../README.md) · See also: [Testing](TESTING.md) · [Security](SECURITY.md) · [Database](DATABASE.md)

The portal runs on **Vercel**, its data is in **MongoDB Atlas**, and every push to `main` goes live.

## MongoDB Atlas

1. Create a cluster in **Mumbai (ap-south-1)**.
2. **Database Access:** add a user with *Read and write* on `academic_registration` only.
3. **Network Access:** Vercel has no fixed addresses on its normal plans, so `0.0.0.0/0` is needed. The strong database password is then what protects the data.
4. **Connect → Drivers:** copy the connection string. Special characters in the password must be URL-encoded (`@` becomes `%40`).

## Vercel

1. Import the repository. Vercel recognises Next.js; change nothing.
2. **Settings → Environment Variables**, for Production:

   | Name | Value |
   | --- | --- |
   | `MONGODB_URI` | The connection string, **without quotes** |
   | `MONGODB_DB` | `academic_registration` |
   | `SESSION_SECRET` | `openssl rand -hex 32` |

   Give Preview deployments a *different* database. Previews are public addresses.
3. Deploy, then add the domain under **Settings → Domains**.

### Keep `vercel.json`

```json
{ "regions": ["bom1"] }
```

It runs the server in Mumbai, next to the database. Without it Vercel uses the United States, and signing in takes about 1.6 seconds instead of 0.2. Save it as plain UTF-8: an invisible byte-order mark at the start makes Vercel call it invalid.

### Changing `SESSION_SECRET`

Everyone is signed out, and the passwords students chose can no longer be shown to admins. Students can still sign in with them. Change it at once if it may have leaked.

## The first administrator

An empty database has no accounts. Run this once, with `.env` filled in. It prints the password:

```bash
node --env-file=.env --input-type=module -e "
import { MongoClient } from 'mongodb'
import { issueFirstPassword } from './src/lib/passwords.js'
const mongo = new MongoClient(process.env.MONGODB_URI)
const { password, fields } = await issueFirstPassword()
await mongo.db(process.env.MONGODB_DB || 'academic_registration').collection('admins')
  .insertOne({ _id: '9000000001', name: 'First Admin', ...fields })
console.log(password)
await mongo.close()"
```

Sign in with that ID and password, change the password, and add everyone else from **Admin Accounts**. Then import buckets, courses, faculty and students, in that order.

## A locked-out administrator

Another admin can reset them from **Admin Accounts**. If nobody can sign in:

```bash
node --env-file=.env scripts/reset-admin.mjs <admin ID>
```

## The old database

`scripts/migrate-to-atlas.mjs` copied everything from the first version's Turso database. It refuses to run twice. Nothing else uses Turso.

## Problems

| What you see | Cause and fix |
| --- | --- |
| *The portal is temporarily unavailable* (503) | Vercel → Logs. Usually `MONGODB_URI` is wrong, has quotes, or Atlas blocks the address. |
| `SESSION_SECRET must be set…` in the logs | Missing, or shorter than 32 characters |
| `tlsv1 alert internal error` | The address is not allowed under Atlas → Network Access |
| Signing in is slow | Look at the `x-vercel-id` response header. It should read `…::bom1::…`; if not, `vercel.json` is missing. |
| A change is not live | Vercel → Deployments: did the build fail? Redeploy after changing an environment variable. |
| *Too many attempts* | Wait 5 minutes. Resetting the password does not clear the wait. |

To undo a bad release: **Vercel → Deployments → the last good one → Promote to Production**. This does not undo changes to data.
