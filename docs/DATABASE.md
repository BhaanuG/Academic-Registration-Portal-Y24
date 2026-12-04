# Database

[← README](../README.md) · See also: [API](API.md) · [Deployment](DEPLOYMENT.md) · [Security](SECURITY.md)

MongoDB Atlas, database `academic_registration`. Collections are created when first used; there is nothing to set up. `_id` is always the natural ID, so a record can never exist twice.

Documents are built and checked in `src/lib/records.js`. Nothing outside the fields below can be written through the API.

## `students`: `_id` is the 10-digit roll number

| Field | Type | Notes |
| --- | --- | --- |
| `name`, `gender`, `specialization`, `residencyStatus` | text | |
| `department`, `year`, `batch` | text | |
| `dateOfBirth` | text | `YYYY-MM-DD` |
| `cluster` | text | `Cluster 1` or `Cluster 2` |
| `universityEmail` | text | Made from the roll number |
| `mobileNumber`, `parentName`, `parentPhoneNumber` | text | |
| `counselor` | object | `name`, `employeeId`, `designation`, `mobileNumber`, `email` |
| `passwordHash` | text | `salt:hash` (scrypt). Used to sign in. |
| `passwordCipher` | text or null | Encrypted copy of a password the student chose, for admins. `null` on a first password. |
| `updatedAt` | date | |

`passwordHash` and `passwordCipher` are never sent to a browser.

## `admins`: `_id` is the 10-digit admin ID

`name`, `email`, `passwordHash`, `lastActiveAt`, `updatedAt`. There is no readable copy of an admin's password.

## `faculty`: `_id` is the employee ID

| Field | Type | Notes |
| --- | --- | --- |
| `name`, `designation`, `department` | text | |
| `section` | text | For example `S - 7`; may be empty |
| `components` | list | From `L`, `T`, `P`, `S` |
| `courses` | list | Course codes |

## `buckets`: `_id` is the code, such as `C0`

`short` (`PCC-1`), `title`, `sortOrder`, `active`.

## `courses`: `_id` is the course code

| Field | Type | Notes |
| --- | --- | --- |
| `bucket` | text | A bucket's `_id` |
| `name`, `description`, `prerequisite` | text | |
| `credits` | number | |
| `ltps` | list of 4 numbers | Lecture, tutorial, practical and skill hours |
| `components` | list | From `L`, `T`, `P`, `S` |
| `active`, `sortOrder` | | Hidden when `active` is `false` |

## `registrations`: `_id` is the student's roll number

| Field | Notes |
| --- | --- |
| `selections` | Bucket → course code or `NONE` |
| `preferences` | Lecturers and sub-sections ([format](API.md#put-portal-apiregistration)) |
| `lastRoute` | The page to open after signing in |
| `writer`, `seq` | Version of the choices |
| `updatedAt` | |

Deleted together with the student.

## Records of what happened

| Collection | One document per | Fields |
| --- | --- | --- |
| `imports` | Bulk import | `adminId`, `adminName`, `resource`, `file`, `total`, `rows`, `created`, `updated`, `unchanged`, `removed`, `at` |
| `password_views` | Admin looking up a student's password | `adminId`, `adminName`, `studentId`, `at` |
| `rate_limits` | Counter | `count`, `expiresAt`. Removed automatically by an index on `expiresAt`. |

`password_views` has no page in the portal. Look in Atlas: **Browse Collections → password_views**.

## Backups

Export from the Dashboard before every large change. For a complete copy:

```bash
mongodump --uri "$MONGODB_URI" --db academic_registration --out backup
```

A backup holds personal data. Keep it off shared drives and out of this repository.
