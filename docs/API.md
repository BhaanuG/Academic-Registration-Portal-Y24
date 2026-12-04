# API reference

[← README](../README.md) · See also: [Architecture](ARCHITECTURE.md) · [Database](DATABASE.md) · [Security](SECURITY.md)

The API serves the portal's own pages. It lives under `/portal-api`, takes and returns JSON, and identifies the user by the `klef_portal_session` cookie.

Every answer has `ok`. A failed one has a `message` that can be shown to the user:

```json
{ "ok": false, "message": "The ID or password entered is incorrect." }
```

| Status | Meaning |
| --- | --- |
| `400` | The request is wrong; the message says how |
| `401` | Not signed in, or the session has ended |
| `403` | Signed in, but not allowed |
| `404` | No such record or list |
| `409` | Already exists, or changed by someone else meanwhile |
| `429` | Too many requests |
| `503` | The server or database has a problem (details are only in the server log) |

## `/portal-api/auth`

| Method | Who | Body | Result |
| --- | --- | --- | --- |
| `GET` | Anyone | – | `{ user: null }`, or the same as signing in |
| `POST` | Anyone | `{ username, password }` | Signs in. Student: `user`, `student`, `buckets`, `faculty`, `registration`. Admin: `user`. |
| `PUT` | Signed in | `{ currentPassword, newPassword }` | Changes your own password and ends your other sessions |
| `PATCH` | Admin | `{ studentId }` | Resets a student: `{ doc, firstPassword }` |
| `PATCH` | Admin | `{ adminId }` | Gives another admin a new random password: `{ doc, firstPassword }` |
| `DELETE` | Anyone | – | Signs out |

## `/portal-api/<list>`

`<list>` is `students`, `faculty`, `buckets`, `courses` or `admins`. **Administrators only.**

| Method | Address | Result |
| --- | --- | --- |
| `GET` | `/<list>` | `{ docs }` |
| `POST` | `/<list>` | Adds one record: `{ doc }`, plus `firstPassword` for accounts |
| `PUT` | `/<list>?id=…` | Changes a record: `{ doc }`, plus `firstPassword` if a new mobile number changed the password |
| `DELETE` | `/<list>?id=…` | Deletes a record |
| `GET` | `/students?id=…` | `{ password }`: the student's current password, or `null` if it cannot be shown. The lookup is recorded. |
| `GET` | `/registrations` | `{ docs }`: every student's choices |
| `GET` | `/imports` | `{ docs }`: the last 50 imports |

`GET /admins` also marks the caller as online. Open admin pages call it every minute.

### Bulk import: `PATCH /<list>`

For `students`, `faculty`, `buckets` and `courses`. A record holds only the fields to change.

| Step | Body | Result |
| --- | --- | --- |
| 1. Check the whole file | `{ records: [{ row, record }], replace, dryRun: true }` | `problems` (row, ID and message), or the counts `created`, `updated`, `unchanged`, `removed` |
| 2. Save, up to 100 rows at a time | `{ records, log: { id, file, total } }` | Counts, and `ids` |
| 3. Only when replacing the list | `{ keep: [ids], expected, log }` | `{ removed }`. Refused with `409` if the list changed meanwhile. |

At most 5,000 rows per request. One wrong row rejects the request.

## `PUT /portal-api/registration`

**Students only**, for their own choices.

```json
{
  "studentId": "2400000000",
  "selections": { "C0": "24XX0000", "C1": "NONE" },
  "preferences": { "24XX0000-L": ["E1", "E2", "E3"], "24XX0000-P-L1-R1": "A" },
  "lastRoute": "/3-2/2400000000/Name/My-Preference.php",
  "writer": "random name of this page",
  "seq": 4,
  "base": { "writer": null, "seq": null }
}
```

- `selections`: bucket → course code or `NONE`.
- `<course>-L`: three lecturers in order.
- `<course>-<component>-L<lecturer rank>-R<rank>`: sub-section `A`, `B` or `C`.
- `writer`, `seq` and `base` prevent an old tab from overwriting newer choices ([how](ARCHITECTURE.md#saving-choices)).

The answer is `{ registration }` with what was actually stored.

## Limits

| What | Limit |
| --- | --- |
| Requests per account | 300 a minute |
| Sign-ins per network | 1,000 a minute |
| Failed sign-ins per network | 300 an hour |
| Failed sign-ins per account and network | 10 in 5 minutes, 50 a day |

A correct password clears the failures counted for that account.
