<div align="center">

<a href="https://github.com/BhaanuG/Academic-Registration-Portal-Y24">
  <img src="../public/assets/klef-logo-readme.png" alt="KLEF University Logo" width="320" />
</a>

# Academic Registration Portal (Y24 Batch)

**Complete Technical Reference, Architecture Guide, and Course Registration Platform for KLEF CSE-2**

<p align="center">
  <a href="#1-project-introduction--background">Introduction</a> &bull;
  <a href="#4-detailed-feature-documentation">Features</a> &bull;
  <a href="#7-system-frontend--backend-architecture">Architecture</a> &bull;
  <a href="#9-complete-api-documentation">API Reference</a> &bull;
  <a href="#11-directory-structure-onboarding--configuration">Setup</a> &bull;
  <a href="#12-codebase-granular-statistics">Statistics</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.4.6-000000?style=flat-square&logo=next.js" alt="Next.js 16.4.6" />
  <img src="https://img.shields.io/badge/React-19.3.1-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19.3.1" />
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
5. [Complete Application Workflows](#5-complete-application-workflows)
6. [Complete Technology Stack](#6-complete-technology-stack)
7. [System, Frontend & Backend Architecture](#7-system-frontend--backend-architecture)
8. [Database Design & Data Management](#8-database-design--data-management)
9. [Complete API Documentation](#9-complete-api-documentation)
10. [Security & Accessibility Implementation](#10-security--accessibility-implementation)
11. [Directory Structure, Onboarding & Configuration](#11-directory-structure-onboarding--configuration)
12. [Codebase Granular Statistics](#12-codebase-granular-statistics)
13. [Limitations, Roadmap, Governance & Contributors](#13-limitations-roadmap-governance--contributors)

---

## 1. Project Introduction & Background

### What is this project?
**Academic Registration Portal (Y24 Batch)** is a full-stack web application built for **716** CSE-2 undergraduate engineering students and department administrators at **KLEF Deemed to be University (KL University)**.

### What problem does it solve?
Traditional semester course registration workflows suffer from recurring operational failures:
- **Traffic spikes & timeouts:** Registration opens and hundreds of students hit the portal simultaneously, causing pages to freeze.
- **Lost selections:** A dropped connection wipes out 20 minutes of careful subject and faculty selection.
- **Cohort & timetable clashes:** Students accidentally pick a section meant for a different specialization cohort.
- **Lack of verifiable proof:** Students have no confirmation receipt and resort to taking phone photos of their screens.

### Objectives & Intended Users
- **Students (716 Y24 CSE-2):** Guided, mobile-friendly registration from sign-in to downloadable PDF/PNG proof.
- **Administrators / Staff:** Centralized management of student records, faculty component allocations (`L`, `T`, `P`, `S`), bucket rules, course catalogs, and audited password resets.

---

## 2. Complete Project Overview & Key Concepts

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

## 5. Complete Application Workflows

### Student Registration Flow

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

---

## 6. Complete Technology Stack

Verified directly from [`../package.json`](../package.json):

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

## 7. System, Frontend & Backend Architecture

```mermaid
flowchart LR
  U["Students & Admins (Browser)"] -->|"HTTPS / UI"| FE["Next.js 16 + React 19 Frontend"]
  FE -->|"fetch /portal-api/*"| API["Next.js Route Handlers"]
  API -->|"Signed httpOnly Cookie"| AUTH["Session & Rate Limiter"]
  API -->|"CRUD & Queries"| DB[("MongoDB Atlas")]
```

- **Frontend (`src/portal/` & `src/app/(frontend)/`):** Client-rendered React 19 views wrapped in `PortalShell.jsx` with responsive CSS (`src/app/(frontend)/styles.css` and `src/app/(frontend)/styles/`).
- **Backend (`src/app/(frontend)/portal-api/` & `src/lib/`):** Next.js Route Handlers wrapped with `handler()` (`src/lib/db.js`) for uniform `HttpError` JSON responses.

---

## 8. Database Design & Data Management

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

## 9. Complete API Documentation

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

## 10. Security & Accessibility Implementation

- **Security ([SECURITY.md](SECURITY.md)):** Signed `httpOnly` session cookies, rate-limited login (`limitPasswordCheck`), role-based API guards (`requireAccount('admin')`), and audited password lookups (`password_views`).
- **Accessibility ([ACCESSIBILITY.md](ACCESSIBILITY.md)):** Responsive Tailwind v4.0 layout, descriptive `alt` text, and semantic HTML structure; formal WCAG 2.1 AA and screen-reader audits are not yet completed.

---

## 11. Directory Structure, Onboarding & Configuration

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

**Environment Variables ([`.env.example`](../.env.example)):** `MONGODB_URI`, `MONGODB_DB`, `SESSION_SECRET` (plus `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` for `npm run migrate`).

---

## 12. Codebase Granular Statistics

Measured reproducibly across all **137** `git ls-files` tracked files (**131** text files + **6** binary assets) across **24** directories:

- **Total Tracked Files:** `137` (`131` text files, `6` binary assets)
- **Total Bytes (Text):** `918,309`
- **Total Lines:** `29,064` (`25,435` code, `508` comment, `3,121` blank)
- **Total Words:** `84,590`
- **Total Characters:** `892,207` (`679,263` excluding whitespace)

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

---

## 13. Limitations, Roadmap, Governance & Contributors

- **Governance & Guides:** [Architecture](ARCHITECTURE.md) &bull; [Design](DESIGN.md) &bull; [Logic](LOGIC.md) &bull; [Database](DATABASE.md) &bull; [API](API.md) &bull; [Testing](TESTING.md) &bull; [Deployment](DEPLOYMENT.md) &bull; [Student Guide](STUDENT_GUIDE.md) &bull; [Admin Guide](ADMIN_GUIDE.md) &bull; [Contributing](CONTRIBUTING.md) &bull; [Code of Conduct](CODE_OF_CONDUCT.md) &bull; [Security](SECURITY.md) &bull; [Accessibility](ACCESSIBILITY.md) &bull; [MIT License](LICENSE)
- **Lead Author & Maintainer:** [**BhaanuG** (G. Bhaanu Sai)](https://github.com/BhaanuG) — Architecture, Student Portal, Admin Console, Auth & Deployment (`Bhaanugali@gmail.com` / `2400030952@kluniversity.in`)
- **Contributor:** [**Akhilpanvi**](https://github.com/Akhilpanvi) — Security & Database (DB) Management
