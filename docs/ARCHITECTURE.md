# Architecture

[← README](../README.md) · See also: [Logic](LOGIC.md) · [Design](DESIGN.md) · [API](API.md) · [Database](DATABASE.md) · [Security](SECURITY.md) · [Deployment](DEPLOYMENT.md)

## Overview

```mermaid
flowchart LR
  B[Browser<br/>React single-page app] -->|ready-made page| E[Vercel edge]
  B -->|/portal-api, JSON| F[Vercel function, Mumbai<br/>Next.js route handlers]
  F --> L[src/lib<br/>sessions, limits, validation]
  L --> M[(MongoDB Atlas)]
```

- **The page is the same for everyone** and holds no data, so it is built once and served from the nearest location.
- **All data comes from two API routes** after sign-in.
- **The server decides everything that matters.** Checks in the browser are there to help the user, not to protect data.

## Addresses

| Address | Page |
| --- | --- |
| `/3-2/GBS.php` | Sign in (`/` and unknown addresses lead here) |
| `/3-2/<student ID>/<name>/<page>.php` | Student pages |
| `/3-2/Admin/G-Bhaanu-Sai/<page>.php` | Admin pages |
| `/3-2/Developer/G-Bhaanu-Sai.php` | About the developer |
| `/KLEF/…` | Old addresses, redirected to the ones above |

`.php` is only part of the name; there is no PHP. The name in a student address is decoration. Only the ID counts, and it must be the signed-in student.

## Signing in

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as POST /portal-api/auth
  participant D as Database
  B->>A: ID and password
  par at the same time
    A->>D: count the attempt
    A->>D: find the account
  end
  A->>A: compare with the scrypt hash
  A->>D: load courses, faculty, saved choices
  A-->>B: session cookie and everything the portal needs
  A->>D: clear the failed-attempt counters
```

One request opens the portal. Coming back later, `GET /portal-api/auth` returns the same data if the cookie is still valid.

## Saving choices

`src/portal/services/registrationService.js` saves half a second after the last change.

- Each open page has a random `writer` name and counts its saves in `seq`. It also sends the version it started from (`base`).
- The server replaces only that version or an earlier save by the same page. Anything else means another tab or device saved in between, and the answer is `409`.
- Moving between pages stores the last page but does not make a new version.
- `cleanRegistration` in `src/lib/records.js` drops anything that does not exist, on saving **and** on reading. That is why a removed lecturer shows as pending.

## Sections

`sectionFor` in `src/portal/services/academicData.js` works out the section shown next to a lecturer. A section set by an admin is used for the cluster it belongs to (1–50 for Cluster 1, 51–100 for Cluster 2). Otherwise a number is derived from the employee ID, as a placeholder.

## Source map

### `src/app/(frontend)`: Next.js

| File | Purpose |
| --- | --- |
| `layout.jsx` | HTML shell, fonts, title and link preview |
| `page.jsx`, `[...slug]/page.jsx`, `PortalMount.jsx` | Every address shows the single-page app |
| `not-found.jsx` | Page for addresses outside the app |
| `portal-api/auth/route.js` | Sign in, sign out, change and reset passwords |
| `portal-api/[resource]/route.js` | Records, bulk import, saving a registration |
| `styles.css`, `styles/*.css` | Stylesheets, one per area. `platform-responsive.css` adapts them to screen sizes and comes last. |

### `src/lib`: server only

| File | Purpose |
| --- | --- |
| `db.js` | One shared connection; turns errors into JSON answers |
| `portal-auth.js` | Creates and checks session cookies; `requireAccount(role)` |
| `passwords.js` | Hashing, first passwords, and the encrypted copy admins can read |
| `rate-limit.js` | Counters in the database |
| `records.js` | Validation and translation between forms, documents and pages. No database code. |
| `catalogue.js` | Loads courses, buckets and faculty |
| `make-*.js(x)` | Support for the Figma Make site settings the project began with |

### `src/portal`: the app

| Folder or file | Purpose |
| --- | --- |
| `app/routes.jsx` | Addresses and the student page wrapper |
| `context/AuthContext.jsx` | Who is signed in; loads the data before any page is shown |
| `components/common/Select.jsx` | The portal's own dropdown, used like `<select>` |
| `components/common/PasswordInput.jsx`, `PasswordRules.jsx` | Password field and strength list |
| `components/common/OverlayPortal.jsx` | Puts dialogs above everything else |
| `components/layout/` | Student header, menu and footer |
| `components/academic/PreferenceSelect.jsx` | Lecturer choice |
| `hooks/useAutoClear.js` | Makes messages disappear after 7 seconds |
| `pages/*.jsx` | Student pages, sign-in and the developer page |
| `pages/Admin.jsx` | Admin header and menu; loads the lists and saves records |
| `pages/admin/adminConfig.js` | The fields of every admin form. Export and import use the same list. |
| `pages/admin/bulkExport.js`, `bulkImport.js`, `BulkDataPanel.jsx` | CSV out and in |
| `pages/admin/StudentLoginDialog.jsx` | *Login with Student ID* |
| `services/request.js` | Every call to the API goes through here |
| `services/registrationService.js` | Autosave |
| `utils/routes.js`, `utils/validation.js` | Addresses; password rules, also used by the server |

## Screen sizes

| Width | Layout |
| --- | --- |
| up to 640 px | Phone: single column, stacked footer |
| up to 960 px | Menu button instead of the menu bar |
| 961–1080 px | Menu bar with smaller gaps |
| from 2200 px | The same layout, 25% larger (75% from 3000 px on tall screens) |

Wide tables scroll sideways inside their own box; the page itself never does.

## Known limits

- The lecturer list in Faculty Preferences offers **every lecturer who takes lectures, for every course**, not only those assigned to it.
- A faculty member has one section number, so someone who teaches several sections cannot be fully described.
- The credit maximum (25) is shown but not enforced.
- The portal does not send email or messages.
