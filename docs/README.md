<div align="center">

<a href="https://github.com/BhaanuG/Academic-Registration-Portal-Y24">
  <img src="../public/assets/klef-logo-readme.png" alt="KLEF University Logo" width="320" />
</a>

# Academic Registration Portal (Y24 Batch)

**Complete Technical Reference, Architecture Guide, and Course Registration Platform for KLEF CSE-2**

<p align="center">
  <b>Built by <a href="mailto:Bhaanugali@gmail.com">Bhaanu G (G. Bhaanu Sai)</a></b><br/>
  <code>Student ID / Reg No: 2400030952</code> &bull; 
  <a href="mailto:Bhaanugali@gmail.com">Bhaanugali@gmail.com</a> &bull; 
  <a href="mailto:2400030952@kluniversity.in">2400030952@kluniversity.in</a> &bull; 
  <a href="https://github.com/BhaanuG/Academic-Registration-Portal-Y24">GitHub Repository</a>
</p>

<p align="center">
  <a href="#1-project-introduction--background">Introduction</a> &bull;
  <a href="#4-detailed-feature-documentation">Features</a> &bull;
  <a href="#6-complete-page-address-map">Page Map</a> &bull;
  <a href="#7-system-frontend--backend-architecture">Architecture</a> &bull;
  <a href="#10-complete-api-documentation">API Reference</a> &bull;
  <a href="#12-directory-structure-onboarding--configuration">Setup</a> &bull;
  <a href="#13-codebase-granular-statistics">Statistics</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Active%20Students-716-blue?style=flat-square" alt="Students" />
  <img src="https://img.shields.io/badge/Faculty%20Members-12-indigo?style=flat-square" alt="Faculty" />
  <img src="https://img.shields.io/badge/Course%20Buckets-7-orange?style=flat-square" alt="Buckets" />
  <img src="https://img.shields.io/badge/Next.js-16.4.6-000000?style=flat-square&logo=next.js" alt="Next.js 16.4.6" />
  <img src="https://img.shields.io/badge/React-19.3.1-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19.3.1" />
  <img src="https://img.shields.io/badge/Tailwind-v4.0-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas%207.10-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB Atlas" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" />
</p>

</div>

---

## Table of Contents

1. [Project Introduction & Background](#1-project-introduction--background)
2. [Complete Project Overview & Key Concepts](#2-complete-project-overview--key-concepts)
3. [User Roles & Permissions](#3-user-roles--permissions)
4. [Detailed Feature Documentation](#4-detailed-feature-documentation)
5. [How It Works (Student & Admin)](#5-how-it-works-student--admin)
6. [Complete Page Address Map](#6-complete-page-address-map)
7. [System, Frontend & Backend Architecture](#7-system-frontend--backend-architecture)
8. [Complete Technology Stack](#8-complete-technology-stack)
9. [Database Design & Data Management](#9-database-design--data-management)
10. [Complete API Documentation](#10-complete-api-documentation)
11. [Security & Accessibility Implementation](#11-security--accessibility-implementation)
12. [Directory Structure, Onboarding & Configuration](#12-directory-structure-onboarding--configuration)
13. [Codebase Granular Statistics](#13-codebase-granular-statistics)
14. [Implementation Deep-Dive & Maintainer Guide](#14-implementation-deep-dive--maintainer-guide)
15. [Functional Implementation & API-to-UI Mapping](#15-functional-implementation--api-to-ui-mapping)
16. [Authentication, Security & Data Lifecycle Deep Dive](#16-authentication-security--data-lifecycle-deep-dive)
17. [Testing, Deployment & Production Operations](#17-testing-deployment--production-operations)
18. [Limitations, Roadmap, Governance & Contributors](#18-limitations-roadmap-governance--contributors)

---

## 1. Project Introduction & Background

### What is this project?
**Academic Registration Portal (Y24 Batch)** is a full-stack web application built for **716** CSE-2 undergraduate engineering students and department administrators at **KLEF Deemed to be University (KL University)**.

### What problem does it solve?
Traditional semester course registration workflows suffer from recurring operational failures:
- **Traffic spikes & timeouts:** Registration opens, and hundreds of students hit the website at once — pages freeze or time out.
- **Lost selections:** A student spends 20 minutes carefully picking subjects, only for a dropped connection to wipe out their selections.
- **Cohort & timetable clashes:** Students accidentally pick a section meant for a different specialization cohort.
- **Lack of verifiable proof:** Nobody knows for sure if their choices were saved, and students have to take phone photos of their screens as proof.

### Objectives & Intended Users
- **Students (716 Y24 CSE-2):** Guided, mobile-friendly registration from sign-in to downloadable PDF/PNG proof.
- **Administrators / Staff:** Centralized management of student records, faculty component allocations (`L`, `T`, `P`, `S`), bucket rules, course catalogs, and audited password resets.

---

## 2. Complete Project Overview & Key Concepts

The following domain concepts define how courses, cohorts, and faculty preferences are structured across the portal:

| Concept | Plain-English Meaning |
| :--- | :--- |
| **Cluster (`Cluster 1` / `Cluster 2`)** | Pre-assigned specialization cohort. The portal locks each student into their assigned cluster so they cannot register for the wrong group. |
| **Academic Buckets (7 Buckets)** | Curriculum courses grouped into 7 themed categories. Live credit tracking prevents under- or over-selecting credits. |
| **Course Components (`L`, `T`, `P`, `S`)** | **L**ecture, **T**utorial, **P**ractical (Lab), and **S**kill sessions. Different professors can teach different components of the same course. |
| **Faculty Preferences (1st / 2nd / 3rd)** | Ranked professor choices submitted per component so the department can allocate seats fairly. |

---

## 3. User Roles & Permissions

Authorization is enforced server-side in `src/lib/portal-auth.js` via `getAccount()` and `requireAccount(role)`:

| Capability | Student | Administrator |
| :--- | :---: | :---: |
| Sign in with 10-digit ID & password/DOB | Yes | Yes |
| View academic overview, counselor & credit summary | Yes | — |
| Verify assigned cohort (`Cluster 1` / `Cluster 2`) | Yes | — |
| Select courses across 7 academic buckets | Yes | — |
| Rank 1st / 2nd / 3rd faculty per `L`, `T`, `P`, `S` | Yes | — |
| Browse Faculty Directory & export PDF / PNG receipt | Yes | — |
| Manage all 716 students, faculty, buckets & courses | — | Yes (`requireAccount('admin')`) |
| Audited student password lookup & reset | — | Yes (`password_views` audit log) |

---

## 4. Detailed Feature Documentation

### 4.1 Authentication & Session Management
- **Purpose:** Authenticate students and admins using their 10-digit University ID and password/DOB.
- **Technical Implementation:** `POST /portal-api/auth` in `src/app/(frontend)/portal-api/auth/route.js` checks `limitPasswordCheck` (`src/lib/rate-limit.js`), queries `admins` and `students` in MongoDB, verifies the password via `verifyPassword()` (`src/lib/passwords.js`), and sets a signed `httpOnly` session cookie via `startSession()`.
- **Validation & Errors:** Returns `400` for malformed 10-digit IDs and `401` for invalid credentials.

### 4.2 Student Course & Faculty Preference Workflow
- **Purpose:** Guide students through cluster verification, 7-bucket course selection, and `L`/`T`/`P`/`S` faculty ranking.
- **Technical Implementation:** React 19 pages under `src/portal/pages/` (`AcademicOverview.jsx`, `ClusterSelection.jsx`, `SubjectSelection.jsx`, `FacultyPreferences.jsx`, `FacultyDirectory.jsx`, `MyPreference.jsx`, `MyProfile.jsx`).
- **Exports:** Uses `jspdf` + `jspdf-autotable` for PDF Faculty Directory export and `html-to-image` for PNG Preference Receipt download.

### 4.3 Administrator Console & Audited Password Lookup
- **Purpose:** Enable staff to manage all 716 students, faculty allocations, buckets, and courses.
- **Technical Implementation:** Admin pages under `src/portal/pages/admin/` (`DashboardPage.jsx`, `StudentsPage.jsx`, `FacultyPage.jsx`, `BucketsPage.jsx`, `CoursesPage.jsx`) backed by `/portal-api/[resource]`.
- **Audit Trail:** Viewing a student's password (`GET /portal-api/students?id=...`) writes an audit record to `password_views` *before* returning the password.

---

## 5. How It Works (Student & Admin)

### Student Journey

1. **Simple Sign-In (`/KLEF/3-2/GBS.php`)**: Sign in with your 10-digit University Registration Number and registered Date of Birth (or custom password).
2. **Academic Overview (`Academic-Overview.php`)**: View your enrollment identity, assigned counselor, registration progress, and credit summary.
3. **Cluster Confirmation (`Cluster-Selection.php`)**: Automatically locks you into your assigned cohort (`Cluster 1` or `Cluster 2`).
4. **Course Selection (`Subject-Selection.php`)**: Pick subjects across the 7 academic buckets with live credit tracking.
5. **Faculty Preferences & Directory (`Faculty-Preferences.php`, `Faculty-Directory.php`)**: Rank 1st, 2nd, and 3rd choice professors per component (`L`, `T`, `P`, `S`) and export the Faculty Directory as a PDF.
6. **Summary & Profile (`My-Preference.php`, `My-Profile.php`)**: Review your final preference grid, download a PNG receipt, and manage your password.

### Administrator Workspace (`/KLEF/3-2/Admin/G-Bhaanu-Sai/Dashboard.php`)

- **Dashboard**: Live registration statistics and quick actions.
- **Students Management**: Search, filter, inspect, and update all **716** student records.
- **Faculty Allocations**: Search faculty, inspect assigned courses and components (`L`, `T`, `P`, `S`), and manage allocations.
- **Course Buckets & Catalog**: Configure the 7 academic bucket rules and manage curriculum courses.
- **Reset Password**: Reset student passwords or use the Admin-only **Login to Student ID** lookup to troubleshoot a student's view.

---

## 6. Complete Page Address Map

All student, administrator, and developer views are mapped to their respective routes below:

| View | Web Address | Who uses it | Purpose |
| :--- | :--- | :--- | :--- |
| **Sign-In** | `/KLEF/3-2/GBS.php` | Students & Staff | Login with 10-digit ID and DOB / password |
| **Overview** | `/KLEF/3-2/{id}/{name}/Academic-Overview.php` | Students | Progress, credit summary, and counselor info |
| **Cluster** | `/KLEF/3-2/{id}/{name}/Cluster-Selection.php` | Students | View specialization cohort (`Cluster 1` or `2`) |
| **Courses** | `/KLEF/3-2/{id}/{name}/Subject-Selection.php` | Students | Pick subjects across 7 buckets |
| **Faculty** | `/KLEF/3-2/{id}/{name}/Faculty-Preferences.php` | Students | Rank 1st, 2nd, and 3rd choice professors |
| **Directory** | `/KLEF/3-2/{id}/{name}/Faculty-Directory.php` | Students | Searchable faculty directory with PDF export |
| **Summary** | `/KLEF/3-2/{id}/{name}/My-Preference.php` | Students | Final review grid with PNG receipt download |
| **Profile** | `/KLEF/3-2/{id}/{name}/My-Profile.php` | Students | Personal info and password management |
| **Admin** | `/KLEF/3-2/Admin/G-Bhaanu-Sai/Dashboard.php` | Staff / Admin | Overall registration stats and quick actions |
| **Students** | `/KLEF/3-2/Admin/G-Bhaanu-Sai/Students.php` | Staff / Admin | Search and manage all 716 student records |
| **Faculty** | `/KLEF/3-2/Admin/G-Bhaanu-Sai/Faculty.php` | Staff / Admin | Search and inspect faculty assignments |
| **Buckets** | `/KLEF/3-2/Admin/G-Bhaanu-Sai/Buckets.php` | Staff / Admin | Configure academic bucket rules |
| **Catalog** | `/KLEF/3-2/Admin/G-Bhaanu-Sai/Courses.php` | Staff / Admin | View curriculum courses |
| **About Me** | `/KLEF/3-2/Developer/G-Bhaanu-Sai.php` | Everyone | Developer portfolio and bio |

---

## 7. System, Frontend & Backend Architecture

### High-Level System Architecture

Requests flow from the React 19 client UI to Next.js App Router API handlers, which validate `httpOnly` session cookies and persist records to MongoDB Atlas:

```mermaid
flowchart LR
  U["Students & Admins (Browser)"] -->|"HTTPS / UI"| FE["Next.js 16 + React 19 Frontend"]
  FE -->|"fetch /portal-api/*"| API["Next.js Route Handlers"]
  API -->|"Signed httpOnly Cookie"| AUTH["Session & Rate Limiter"]
  API -->|"CRUD & Queries"| DB[("MongoDB Atlas")]
```

### Student Registration Workflow

```mermaid
flowchart LR
  S1["1. Sign-In (/KLEF/3-2/GBS.php)"] --> S2["2. Academic Overview"]
  S2 --> S3["3. Cluster Cohort (1 or 2)"]
  S3 --> S4["4. Course Selection (7 Buckets)"]
  S4 --> S5["5. Faculty Preferences (L/T/P/S)"]
  S5 --> S6["6. Summary & PNG/PDF Receipt"]
```

### Authentication Sequence

```mermaid
sequenceDiagram
  participant User as Student / Admin
  participant UI as Sign-In Page
  participant API as POST /portal-api/auth
  participant DB as MongoDB Atlas
  User->>UI: Enter 10-digit ID & Password/DOB
  UI->>API: POST { username, password }
  API->>DB: limitPasswordCheck + findOne(admins/students)
  API->>API: verifyPassword()
  API-->>UI: Set httpOnly Session Cookie + Portal State
```

### Administrator Workflow & API Request Lifecycle

```mermaid
flowchart LR
  A["Admin Console"] -->|"GET/POST/PUT/DELETE /portal-api/[resource]"| H["handler() (src/lib/db.js)"]
  H -->|"requireAccount('admin')"| R["Role Guard (src/lib/portal-auth.js)"]
  R -->|"parse[resource]()"| V["Validation (src/lib/records.js)"]
  V -->|"MongoDB Driver"| DB[("MongoDB Atlas")]
```

- **Frontend (`src/portal/` & `src/app/(frontend)/`):** Client-rendered React 19 views wrapped in `PortalShell.jsx` with responsive CSS (`src/app/(frontend)/styles.css` and `src/app/(frontend)/styles/`).
- **Backend (`src/app/(frontend)/portal-api/` & `src/lib/`):** Next.js Route Handlers wrapped with `handler()` (`src/lib/db.js`) for uniform `HttpError` JSON responses.

---

## 8. Complete Technology Stack

All core dependencies and tooling below are verified directly from [`../package.json`](../package.json):

| Category | Technology | Version | Actual Usage |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js | `^16.4.6` | App Router, SSR, and `/portal-api/*` route handlers |
| **UI Library** | React / React DOM | `19.3.1` | Interactive client pages, modals, and state management |
| **Styling** | Tailwind CSS | `^4.0.0` | Responsive utility-first styling via `@tailwindcss/postcss` |
| **Database** | MongoDB (`mongodb`) | `^7.10.0` | Persistent storage for all portal collections |
| **Icons** | Lucide React | `^0.468.0` | UI icons across student and admin dashboards |
| **PDF Export** | `jspdf` + `jspdf-autotable` | `^4.2.1` / `^5.0.9` | Printable PDF Faculty Directory |
| **Image Export** | `html-to-image` | `1.11.13` | Downloadable PNG Preference Receipt |
| **Testing** | Node.js Test Runner | `node --test` | End-to-end test suite in `tests/e2e.test.mjs` |
| **Formatter** | `oxfmt` | `^0.73.0` | Code formatting via `npm run format` |

---

## 9. Database Design & Data Management

MongoDB Atlas (`MONGODB_DB=academic_registration`) stores:
- `students` — Student profiles, clusters, and password hashes
- `admins` — Administrator accounts and `lastActiveAt` timestamps
- `faculty` — Faculty members, assigned courses, and `L`/`T`/`P`/`S` components
- `buckets` — 7 academic bucket definitions and credit rules
- `courses` — Curriculum course catalog
- `registrations` — Student course selections and ranked faculty preferences
- `imports` — Import history logs
- `password_views` — Audit log of admin student-password lookups

See [Database Documentation](DATABASE.md) for full schema details.

---

## 10. Complete API Documentation

All backend endpoints live under `src/app/(frontend)/portal-api/` and return structured JSON responses:

| Method | Endpoint | Auth / Role | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/portal-api/auth` | Optional | Returns current user + portal state (`{ user: null }` if signed out) |
| `POST` | `/portal-api/auth` | Public (rate-limited) | Validates 10-digit ID + password, sets `httpOnly` cookie |
| `PUT` | `/portal-api/auth` | Authenticated | Updates current user's password |
| `DELETE` | `/portal-api/auth` | Optional | Clears session cookie (logout) |
| `GET` | `/portal-api/[resource]` | Admin | Lists `students`, `faculty`, `buckets`, `courses`, `admins`, `registrations`, `imports`, or audited student password (`?id=`) |
| `POST` / `PUT` / `DELETE` | `/portal-api/[resource]` | Admin (or Student for own registration) | Creates, updates, or deletes records in MongoDB |

See [API Reference](API.md) for full request/response payloads.

---

## 11. Security & Accessibility Implementation

- **Security ([SECURITY.md](SECURITY.md)):** Signed `httpOnly` session cookies, rate-limited login (`limitPasswordCheck`), role-based API guards (`requireAccount('admin')`), and audited password lookups (`password_views`).
- **Accessibility ([ACCESSIBILITY.md](ACCESSIBILITY.md)):** Responsive Tailwind v4.0 layout, descriptive `alt` text, and semantic HTML structure; formal WCAG 2.1 AA and screen-reader audits are not yet completed.

---

## 12. Directory Structure, Onboarding & Configuration

```text
Academic-Registration-Portal-Y24/
├── src/
│   ├── app/(frontend)/          # Next.js App Router pages, styles, and /portal-api/* routes
│   ├── lib/                     # MongoDB client, auth, rate-limiting, catalogue & record helpers
│   └── portal/                  # React UI components, student pages, admin pages, and utils
├── docs/                        # All Markdown documentation, guides, and LICENSE
├── public/assets/               # Static images and logos (including klef-logo-readme.png)
├── scripts/                     # Utility scripts (count-code.mjs, migrate-to-atlas.mjs)
├── tests/                       # End-to-end test suite (e2e.test.mjs)
├── .env.example                 # Environment variable template
└── package.json                 # Dependencies and npm scripts
```

**Quick Start:**
```bash
git clone https://github.com/BhaanuG/Academic-Registration-Portal-Y24.git
cd "Academic-Registration-Portal-Y24"
npm install
cp .env.example .env.local
npm run dev
```

**Verification & Build Commands:**
- `npm test` — Runs `node --test tests/e2e.test.mjs`
- `npm run format` — Formats codebase with `oxfmt`
- `npm run build` — Builds the Next.js production bundle
- `npm start` — Starts the production server
- `npm run count` — Runs `scripts/count-code.mjs`

**Environment Variables ([`.env.example`](../.env.example)):** `MONGODB_URI`, `MONGODB_DB`, `SESSION_SECRET` (plus `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` for `npm run migrate`).

**Troubleshooting:**
- **`MONGODB_URI` missing / connection error:** Ensure `.env.local` exists (copied from `.env.example`) with a valid MongoDB Atlas connection string.
- **Port `3000` already in use:** Stop the other process on port `3000` or run `npx next dev --port 3001`.
- **`npm test` fails with `Set MONGODB_URI`:** Provide `MONGODB_URI` in your environment before running `npm test` (`tests/e2e.test.mjs`).

---

## 13. Codebase Granular Statistics

Measured reproducibly across all **137** `git ls-files` tracked files (**131** text files + **6** binary assets) across **24** directories:

### Repository-Wide Totals (Text Files)
- **Total Tracked Files:** `137` (`131` text files, `6` binary assets)
- **Total Bytes (Text):** `918,309`
- **Total Lines:** `29,064` (`25,435` code, `508` comment, `3,121` blank)
- **Total Words:** `84,590`
- **Total Characters:** `892,207` (`679,263` excluding whitespace)

### Language-Wise Breakdown

| Language / Type | Files | Code Lines | Comment Lines | Blank Lines | Total Lines | Words | Characters |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| CSS | 18 | 11,342 | 236 | 1,883 | 13,461 | 27,214 | 269,205 |
| React JSX | 42 | 6,881 | 47 | 513 | 7,441 | 21,456 | 285,279 |
| JSON | 9 | 3,355 | 0 | 0 | 3,355 | 5,923 | 112,838 |
| JavaScript | 25 | 1,587 | 138 | 163 | 1,888 | 9,539 | 77,423 |
| Markdown | 19 | 1,403 | 0 | 466 | 1,869 | 14,634 | 94,468 |
| JavaScript (ESM) | 6 | 697 | 43 | 71 | 811 | 4,863 | 42,667 |
| Git Config | 2 | 120 | 41 | 14 | 175 | 670 | 8,259 |
| Other Config / Script | 9 | 45 | 0 | 10 | 55 | 253 | 1,724 |
| Env Template | 1 | 5 | 3 | 1 | 9 | 38 | 344 |

### Directory-Level Breakdown

| Directory | Files | Total Lines | Code Lines | Comment Lines | Blank Lines | Words | Characters | Bytes |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `src/` | 84 | 22,781 | 19,802 | 421 | 2,558 | 58,181 | 631,682 | 651,146 |
| `(root)` | 19 | 4,408 | 4,154 | 46 | 208 | 12,522 | 164,076 | 167,822 |
| `docs/` | 13 | 1,071 | 787 | 0 | 284 | 9,044 | 54,009 | 56,133 |
| `tests/` | 1 | 511 | 450 | 22 | 39 | 3,442 | 30,265 | 30,782 |
| `scripts/` | 3 | 243 | 198 | 19 | 26 | 1,299 | 11,210 | 11,455 |
| `.figma/` | 11 | 50 | 44 | 0 | 6 | 102 | 965 | 971 |

### Top 5 Largest Files (by Bytes)
1. `src/app/(frontend)/styles.css` — `118,336` bytes (`6,232` lines)
2. `package-lock.json` — `113,693` bytes (`3,245` lines)
3. `src/portal/pages/FacultyPreferences.jsx` — `31,982` bytes (`734` lines)
4. `tests/e2e.test.mjs` — `30,782` bytes (`511` lines)
5. `docs/AGENTS.md` — `25,263` bytes (`496` lines)

*Counting methodology: Computed via Python over `git ls-files` UTF-8 text files. Blank lines have no non-whitespace characters; `/* ... */`, `//`, and `#` lines are classified as comments for their respective languages; words are whitespace-delimited tokens; binary assets (`.png`, etc.) are excluded from text counts.*

---

## 14. Implementation Deep-Dive & Maintainer Guide

### 14.1 Core Server Modules (`src/lib/`)

| Module | Key Exports | Responsibility |
| :--- | :--- | :--- |
| `src/lib/db.js` | `getDb()`, `handler()`, `HttpError` | Manages the MongoDB Atlas client connection and wraps Next.js Route Handlers so thrown `HttpError(status, message)` instances return uniform JSON error responses. |
| `src/lib/portal-auth.js` | `getAccount()`, `requireAccount(role)`, `startSession()`, `endSession()` | Reads and verifies signed `httpOnly` session cookies and enforces Student vs. Admin (`requireAccount('admin')`) access control. |
| `src/lib/passwords.js` | `verifyPassword()`, `hashPassword()`, `issueFirstPassword()`, `readStudentPassword()` | Handles password hashing, verification, initial password issuance, and admin password retrieval. |
| `src/lib/rate-limit.js` | `limitPasswordCheck(db, request, id)` | Enforces rate limiting on `/portal-api/auth` login and password-change attempts. |
| `src/lib/catalogue.js` | `loadCatalogue(db)` | Loads visible and complete course/bucket/faculty catalogue data for student and admin views. |
| `src/lib/records.js` | `parse`, `toAdminRow`, `cleanRegistration`, `InvalidRecord` | Validates incoming payloads (`parse[resource]`), formats admin table rows, and reconciles student registrations against active courses/faculty. |

### 14.2 Database Relationships (MongoDB Atlas)

```mermaid
erDiagram
  STUDENTS ||--o| REGISTRATIONS : "submits (_id)"
  BUCKETS ||--o{ COURSES : "contains (bucket)"
  COURSES ||--o{ FACULTY : "assigned to (courses[])"
  ADMINS ||--o{ PASSWORD_VIEWS : "audits (adminId)"
  STUDENTS ||--o{ PASSWORD_VIEWS : "target (studentId)"
```

### 14.3 Extending & Maintaining the Codebase

- **Adding an Admin Resource:** Add the resource key to `RESOURCES` in `src/app/(frontend)/portal-api/[resource]/route.js` and define its `parse[resource]` and `toAdminRow[resource]` handlers in `src/lib/records.js`.
- **Adding a Portal Page:** Create the React component under `src/portal/pages/` (or `src/portal/pages/admin/`) and wire its route in the frontend router under `src/app/(frontend)/`.
- **Verifying Changes:** Run `npm run format` (`oxfmt`), `npm test` (`node --test tests/e2e.test.mjs` with `MONGODB_URI`), and `npm run build` before committing.

---

## 15. Functional Implementation & API-to-UI Mapping

### 15.1 Student Portal Modules (`src/portal/pages/`)

| Page Component | Route | Responsibility & Data Flow |
| :--- | :--- | :--- |
| `AcademicOverview.jsx` | `Academic-Overview.php` | Displays student identity, counselor details, and live registration progress from `openPortal()`. |
| `ClusterSelection.jsx` | `Cluster-Selection.php` | Displays and locks the student's assigned cohort (`Cluster 1` or `Cluster 2`). |
| `SubjectSelection.jsx` | `Subject-Selection.php` | Renders the 7 academic buckets with live credit validation and persists selections. |
| `FacultyPreferences.jsx` | `Faculty-Preferences.php` | Lets students rank 1st, 2nd, and 3rd choice faculty per `L`, `T`, `P`, `S` component. |
| `FacultyDirectory.jsx` | `Faculty-Directory.php` | Searchable faculty directory with `jspdf` + `jspdf-autotable` PDF export. |
| `MyPreference.jsx` | `My-Preference.php` | Final registration summary grid with `html-to-image` PNG receipt download. |
| `MyProfile.jsx` | `My-Profile.php` | Displays personal details and submits password updates via `PUT /portal-api/auth`. |

### 15.2 Administrator Portal Modules (`src/portal/pages/admin/`)

All admin modules are protected by `requireAccount('admin')` in `src/app/(frontend)/portal-api/[resource]/route.js`:
- **`DashboardPage.jsx`:** Aggregates live registration counts and active admin status (`lastActiveAt` updated on `GET /portal-api/admins`).
- **`StudentsPage.jsx`:** Search, inspect, edit, and reset passwords for all **716** students; password lookups (`GET /portal-api/students?id=...`) write an audit record to `password_views` before returning data.
- **`FacultyPage.jsx`:** Inspects faculty profiles, assigned courses, and `L`/`T`/`P`/`S` component allocations.
- **`BucketsPage.jsx` & `CoursesPage.jsx`:** Configures the 7 academic bucket rules and curriculum course catalog.

### 15.3 API-to-UI Integration Matrix

| Frontend Page | User Action | API Endpoint | Auth Check | Database Operation |
| :--- | :--- | :--- | :--- | :--- |
| Sign-In (`GBS.php`) | Submit 10-digit ID + password | `POST /portal-api/auth` | `limitPasswordCheck` + `verifyPassword` | `findOne` on `admins` / `students`, sets `httpOnly` cookie |
| `MyProfile.jsx` | Change password | `PUT /portal-api/auth` | `requireAccount()` + `verifyPassword` | Updates `passwordHash` in `students` / `admins` |
| `StudentsPage.jsx` | View student password | `GET /portal-api/students?id=...` | `requireAccount('admin')` | Inserts audit log in `password_views`, reads `students` |
| `FacultyPage.jsx` / `BucketsPage.jsx` / `CoursesPage.jsx` | Create / Update / Delete | `POST` / `PUT` / `DELETE /portal-api/[resource]` | `requireAccount('admin')` | Validates via `parse[resource]()` and writes to MongoDB |

---

## 16. Authentication, Security & Data Lifecycle Deep Dive

### 16.1 Authentication & Session Lifecycle
- **Login (`POST /portal-api/auth`):** Validates that `username` is a 10-digit string (`/^\d{10}$/`) and `password` is non-empty (`<= 200` chars). Runs `limitPasswordCheck(db, request, username)` (`src/lib/rate-limit.js`), queries `admins` and `students`, verifies `passwordHash` via `verifyPassword()`, and calls `startSession(role, username, account.passwordHash)` (`src/lib/portal-auth.js`) to set a signed `httpOnly` cookie.
- **Session Check (`GET /portal-api/auth`):** Calls `getAccount()`. Returns `{ user: null }` if unauthenticated, or `openPortal(db, account)` with student profile, catalogue (`loadCatalogue(db)`), and cleaned registration (`cleanRegistration()`).
- **Password Change (`PUT /portal-api/auth`):** Requires `requireAccount()`, validates `newPassword` with `weakPassword()` (`src/portal/utils/validation.js`), rate-limits with `limitPasswordCheck()`, verifies `currentPassword`, and updates `passwordHash`.
- **Logout (`DELETE /portal-api/auth`):** Calls `endSession()` to clear the session cookie.

### 16.2 Error & Failure Handling (`src/lib/db.js`)
All `/portal-api/*` route handlers are wrapped in `handler()`, which catches `HttpError(status, message)` and returns structured JSON error responses:
- **`400 Bad Request`:** Malformed 10-digit ID, invalid `InvalidRecord` payload from `parse[resource]()`, missing bucket, or unknown course code.
- **`401 Unauthorized`:** Invalid ID/password on login or unauthenticated access to `requireAccount()`.
- **`404 Not Found`:** Unknown `[resource]` key or missing student record (`Student record not found.`).

### 16.3 Password & Registration Data Lifecycle

```mermaid
sequenceDiagram
  participant Client as React UI
  participant Auth as /portal-api/auth
  participant Res as /portal-api/[resource]
  participant DB as MongoDB Atlas
  Client->>Auth: PUT { currentPassword, newPassword }
  Auth->>DB: limitPasswordCheck + verifyPassword + updateOne(passwordHash)
  Auth-->>Client: 200 OK
  Client->>Res: GET /portal-api/students?id=2400030952 (Admin)
  Res->>DB: insertOne(password_views) then readStudentPassword()
  Res-->>Client: { password }
```

---

## 17. Testing, Deployment & Production Operations

### 17.1 Testing Architecture (`tests/e2e.test.mjs`)
- **Runner:** Node.js built-in test runner (`node --test tests/e2e.test.mjs` via `npm test`).
- **Database Requirement:** Requires `MONGODB_URI` to be set so the suite can connect and run end-to-end checks against a temporary database.
- **Formatting:** `npm run format` runs `oxfmt` across the codebase.

### 17.2 Build & Deployment Lifecycle (`vercel.json` / Next.js)
- **Local Production Build:** `npm run build` (`next build` with Turbopack) compiles the App Router frontend and `/portal-api/*` route handlers; `npm start` serves the production bundle.
- **Hosting:** `vercel.json` is configured in the repository root for Vercel deployment. Production requires `MONGODB_URI`, `MONGODB_DB`, and `SESSION_SECRET` to be configured in the hosting environment.

```mermaid
flowchart LR
  DEV["npm run dev"] --> FMT["npm run format (oxfmt)"]
  FMT --> TEST["npm test (e2e.test.mjs)"]
  TEST --> BLD["npm run build (next build)"]
  BLD --> PROD["Production (npm start / Vercel)"]
```

## 18. Limitations, Roadmap, Governance & Contributors

### 18.1 Project Governance & Documentation

This project is supported by dedicated technical, operational, security, and contribution guidelines organized by audience and purpose:

- **Technical Documentation:** [Architecture](ARCHITECTURE.md) &bull; [Design](DESIGN.md) &bull; [Logic](LOGIC.md) &bull; [Database](DATABASE.md) &bull; [API](API.md)
- **Development & Operations:** [Testing](TESTING.md) &bull; [Deployment](DEPLOYMENT.md) &bull; [Contributing](CONTRIBUTING.md)
- **User Documentation:** [Student Guide](STUDENT_GUIDE.md) &bull; [Admin Guide](ADMIN_GUIDE.md)
- **Project Policies & Governance:** [Code of Conduct](CODE_OF_CONDUCT.md) &bull; [Security](SECURITY.md) &bull; [Accessibility](ACCESSIBILITY.md) &bull; [MIT License](LICENSE)

### 18.2 Project Limitations & Future Roadmap

- **Current Limitations:** Authentication relies on 10-digit ID and password/DOB rather than OAuth/SSO; automated dependency scanning (e.g., Dependabot) is not configured in `.github/`; formal WCAG 2.1 AA and screen-reader audits have not yet been completed (see [SECURITY.md](SECURITY.md) and [ACCESSIBILITY.md](ACCESSIBILITY.md)).
- **Future Roadmap:** No fixed delivery dates are committed; potential improvements include automated CI/CD workflows, formal accessibility auditing, and expanded test coverage.

### 18.3 Project Ownership & Maintenance

**Lead Author & Maintainer:** [**BhaanuG** (G. Bhaanu Sai)](https://github.com/BhaanuG)  
Contact: `Bhaanugali@gmail.com` &bull; `2400030952@kluniversity.in`

- **Architecture:** Overall application architecture and technical structure.
- **Student Portal:** Development and implementation of student-facing portal functionality.
- **Admin Console:** Development and implementation of administrative functionality.
- **Authentication:** Authentication-related implementation and integration.
- **Deployment:** Deployment configuration and operational setup.

### 18.4 Project Contributors & Acknowledgements

**Contributor:** [**Akhilpanvi**](https://github.com/Akhilpanvi)

- **Security:** Contributions to application security and authentication-related supporting implementation (`src/lib/portal-auth.js`).
- **Database Management:** Contributions to database connectivity and database management (`src/lib/db.js`, MongoDB Atlas integration).

### 18.5 Acknowledgement

We thank all contributors for their engineering efforts in building, securing, and maintaining the Academic Registration Portal (Y24 Batch) for KLEF CSE-2.

---
