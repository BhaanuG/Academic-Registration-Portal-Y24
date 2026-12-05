# Logic

[← README](../README.md) · See also: [Design](DESIGN.md) · [Architecture](ARCHITECTURE.md) · [API](API.md) · [Database](DATABASE.md)

The rules the portal follows, and where each one lives. **Rules marked *server* are enforced by the API.** The others only guide the user on the page and can be bypassed, so they must never be relied on for protection.

## 1. Accounts and signing in

| Rule | Where |
| --- | --- |
| An ID is exactly 10 digits. The same field is used by students and admins. | *server* `auth/route.js` |
| The ID is looked up as an admin and as a student **at the same time**; an admin wins. An ID cannot belong to both (*server*, when adding either). | `auth/route.js`, `[resource]/route.js` |
| The password is compared with the stored scrypt hash. An unknown ID is compared with a dummy hash, so both take as long. | *server* `src/lib/passwords.js` |
| A session lasts 8 hours and carries a signature of the password hash. When the password changes, every older session stops working. | *server* `src/lib/portal-auth.js` |
| Signing in returns everything the portal needs, so one request opens it. | *server* `openPortal` in `auth/route.js` |
| On the sign-in page the form appears at once while the browser asks, in the background, whether someone is already signed in. If the form is submitted first, the background answer is ignored. | `src/portal/context/AuthContext.jsx` |

### Limits

Counted in the `rate_limits` collection, because the servers share no memory. Counters that do not depend on each other are updated together.

```mermaid
flowchart TD
  A[Sign-in attempt] --> B{1,000 a minute<br/>from this network?}
  B -- over --> X[429]
  B -- ok --> C[Count a failure for the network<br/>and for this account + network]
  C --> D{over 300 an hour, or<br/>10 in 5 minutes?}
  D -- yes --> X
  D -- no --> E{50 today for<br/>this account + network?}
  E -- yes --> X
  E -- no --> F{Password correct?}
  F -- no --> G[401, the failure stays counted]
  F -- yes --> H[Sign in, then remove this account's failures<br/>after the answer has been sent]
```

A failure is counted *before* the password is checked, so firing many guesses at once cannot get around the limit. Signed-in requests are limited to 300 a minute per account, because a whole campus can share one network address.

## 2. Passwords

### Strength (*server* and page)

`passwordRules` in `src/portal/utils/validation.js` is the single list. The page ticks the rules off while typing, and the server runs the same function.

1. At least 8 characters
2. A capital letter
3. A small letter
4. A number
5. A symbol (anything that is not a letter, number or space)

The new password must also differ from the current one.

### Where a password comes from

```mermaid
stateDiagram-v2
  [*] --> First: student added
  First --> Chosen: student changes it
  Chosen --> First: admin resets
  First --> First: admin changes the mobile number<br/>(password follows the number)
  Chosen --> Chosen: admin changes the mobile number<br/>(password stays)
```

| Event | What is stored (*server*) |
| --- | --- |
| Student added, or reset by an admin | The first password: the last 10 digits of the mobile number, or a random 10 characters if there is no valid number. Random passwords avoid 0/O and 1/I/L. `passwordCipher` is set to `null`. |
| Mobile number changed | If the student still has the first password, it becomes the new number. Checked by comparing the **old** number with the hash. A password the student chose is never replaced. |
| Student changes the password | The hash, **and** a copy encrypted with AES-256-GCM so admins can read it |
| Admin changes their own password | Only the hash |
| New admin, or an admin reset by another admin | A random password, shown once |

### Reading a student's password (admins only)

`readStudentPassword` in `src/lib/passwords.js`:

1. If there is an encrypted copy, decrypt it. The key is derived from `SESSION_SECRET` with HKDF. The copy only opens together with the student's ID and **current** hash, so a copy from another student, or from before a change, fails.
2. Otherwise, if the mobile number still opens the hash, that number is the password.
3. Otherwise `null` (*Not available*).

Every request is written to `password_views` **before** the answer is sent.

## 3. Choosing courses

| Rule | Where |
| --- | --- |
| The cluster comes from the student's record and cannot be changed in the portal. The page lists which specializations belong to each cluster. | `ClusterSelection.jsx` |
| One course per bucket, or `NONE` (*None of the above*). | Page; *server* `cleanRegistration` |
| A course that is switched off, or whose bucket is switched off, cannot be newly chosen. A student who already had it keeps it until it is switched back on. | *server* `cleanRegistration` |
| The credit total adds up the chosen courses and is shown against a maximum of 25. **The maximum is not enforced.** | `SubjectSelection.jsx` |
| *Electives pending* on the overview counts buckets without a real course. A bucket answered with *None* also counts as pending. | `AcademicOverview.jsx` |

## 4. Choosing lecturers and sub-sections

For each chosen course:

1. **Three lecturers, in order.** Each list leaves out the lecturers already picked in the other two places. **Every lecturer who has the `L` component is offered for every course**, not only those assigned to it.
2. **For every other component** of the course (`T`, `P`, `S`) and under **each** of the three lecturers, rank sub-sections **A, B and C**. A letter already used in that table is left out of the other two places.
3. **Changing a lecturer clears the sub-sections under them**, because those belong to that lecturer's section.

A course counts as *Complete* when all three lecturers are chosen.

Stored in `registrations.preferences`:

| Key | Value | Example |
| --- | --- | --- |
| `<course>-L` | Three employee IDs, `""` for an empty place | `"24CS3105-L": ["E1", "", "E3"]` |
| `<course>-<component>-L<lecturer place>-R<rank>` | `A`, `B` or `C` | `"24CS3105-T-L1-R2": "B"` |

The server (*server* `cleanRegistration`) keeps only what is valid: known buckets and courses, lecturers who exist and take lectures, no lecturer twice, sub-sections only under a chosen lecturer and only for the course's own components, and no letter twice. Anything else is dropped silently, so a removed course or lecturer never stops a student from saving the rest.

### Sections

`sectionFor(course, employee ID, component, cluster)` in `src/portal/services/academicData.js` gives the section shown next to a lecturer:

```text
admin set a section for this person, and it belongs to the student's cluster?
    (Cluster 1: 1–50, Cluster 2: 51–100)
  yes → that section
  no  → number from the employee ID:  Cluster 1: (n mod 20) + 1,  Cluster 2: (n mod 10) + 51
```

The second line is a placeholder until real sections are entered. A sub-section is the section number followed by the letter: section `S - 52`, sub-section `52B`.

## 5. Saving

```mermaid
sequenceDiagram
  participant P as Page
  participant S as Server
  Note over P: change → wait 0.5 s
  P->>S: choices + writer + seq + base
  alt stored version is base, or an earlier save by this writer
    S-->>P: what was stored (invalid choices removed)
  else another tab or device saved in between
    S-->>P: 409
    Note over P: nothing new on this page → reload quietly<br/>otherwise → "changed in another tab"
  end
```

| Rule | Where |
| --- | --- |
| Each open page has a random `writer` name and numbers its saves (`seq`). `base` is the version the page started from. | `registrationService.js` |
| Moving between pages only stores the page (`lastRoute`) and does not create a version, so it cannot make another tab out of date. | *server* `saveRegistration` |
| An answer to an older save from the same page is ignored. | `registrationService.js` |
| A failed save is retried every 5 seconds unless the server refused it for good (signed out, changed elsewhere, too many requests). | `registrationService.js` |
| Signing out with unsaved changes asks first. | `AuthContext.jsx` |
| `lastRoute` is kept only if it is the student's own page. | *server* |

## 6. When the catalogue changes

On every **read** as well as every save, saved choices go through `cleanRegistration` with the full catalogue. A removed course or lecturer therefore simply disappears from the student's choices, and that place shows as pending. Nothing is rewritten in the database until the student saves again.

## 7. Admin records

| Rule | Where |
| --- | --- |
| Only the fields in `parse` (`src/lib/records.js`) can be written. Everything is trimmed and length-limited. | *server* |
| IDs and codes cannot be changed once created. | *server* `PUT` |
| A course's bucket must exist; a faculty member's course codes must exist. | *server* |
| A bucket that still has courses cannot be deleted. | *server* |
| Deleting a student deletes their choices. | *server* |
| An admin cannot delete or reset the account they are signed in with, so there is always at least one admin. | *server* |
| Every admin page reports in once a minute while visible. *Online now* means within the last 2.5 minutes. | `Admin.jsx`, `AdminPresence.jsx` |

## 8. Bulk import

```mermaid
flowchart LR
  F[CSV file] --> R[Read in the browser:<br/>separator, quotes, columns]
  R --> C[Check the whole file<br/>on the server]
  C -- errors --> E[Every wrong row listed<br/>nothing saved]
  C -- ok --> Q{Admin confirms<br/>the counts}
  Q -- replace --> T{types REPLACE}
  Q -- yes --> W[Save 100 rows at a time]
  T -- yes --> W
  W --> D[Replace only: delete what<br/>the file left out]
  W --> H[Import history]
  D --> H
```

| Rule | Where |
| --- | --- |
| Columns are matched by the names in the export, ignoring capitals. An unknown column stops the import. | `bulkImport.js` |
| The separator is guessed from the first line: comma, semicolon or tab. | `bulkImport.js` |
| An empty cell, or a missing column, keeps the stored value. | *server*: the record is merged over the stored one |
| An ID already in the portal, in any mix of capitals, is the same record. The same ID twice in the file is an error naming both rows. | *server* |
| `DD/MM/YYYY` dates are turned into `YYYY-MM-DD`. Yes/No cells become true/false. | `bulkImport.js` |
| A new student needs a 10-digit mobile number, because it becomes their password. | *server* |
| Rows that would change nothing are counted as unchanged and not written. | *server* |
| *Replace* deletes only after all rows are saved, and only if the number to delete is still the one the admin confirmed. | *server* |
| A file that is not UTF-8 CSV (for example `.xlsx`) is refused with instructions. | `bulkImport.js` |

## 9. Bulk export

| Rule | Where |
| --- | --- |
| Data is loaded fresh when the button is pressed. | `bulkExport.js` |
| Columns come from the admin form definitions, so export and import always match. | `adminConfig.js` |
| A cell starting with `=`, `@`, `+` or `-` gets a leading `'` so Excel does not run it as a formula. Phone numbers such as `+91 98765 43210` are left alone. | `toCsv` |
| Files start with a UTF-8 mark so Excel shows names correctly. | `toCsv` |
| *Registration Summary* treats a course that no longer exists as pending. | `exportRows` |

## 10. Messages and time

| Rule | Where |
| --- | --- |
| Success and error messages disappear after 7 seconds. Kept: a new admin's password, the list of wrong import rows, the "not saved" warning. | `useAutoClear.js` |
| The header shows *Semester 6* from 30 November, and *Semester 5* before. | `PortalShell.jsx` |

## Known gaps

- Any lecturer can be chosen for any course (section 4).
- The credit maximum is not enforced (section 3).
- *None of the above* counts as pending on the overview (section 3).
- When a student has not chosen a course in a bucket, the Faculty Directory shows that bucket's first course instead.
