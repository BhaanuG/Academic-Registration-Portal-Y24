<div align="center">

<a href="https://github.com/BhaanuG/Academic-Registration-Portal-Y24">
  <img src="public/assets/klef-logo-readme.png" alt="KLEF University Logo" width="320" />
</a>

# Academic Registration Portal (Y24 Batch)

**Course Registration, Bucket Selection, and Faculty Preference Platform for KLEF CSE-2**

<p align="center">
  <a href="#executive-summary">Overview</a> &bull;
  <a href="#system-architecture">Architecture</a> &bull;
  <a href="#complete-page-address-map">Page Map</a> &bull;
  <a href="#developer-onboarding">Quick Start</a> &bull;
  <a href="#api-reference">API Reference</a> &bull;
  <a href="#documentation-navigation">Docs</a>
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

- [Executive Summary](#executive-summary)
- [Project at a Glance](#project-at-a-glance)
- [Key Concepts (Zero-Knowledge Guide)](#key-concepts-zero-knowledge-guide)
- [Product Capabilities & Roles](#product-capabilities--roles)
- [How It Works (Student & Admin)](#how-it-works-student--admin)
- [Complete Page Address Map](#complete-page-address-map)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Repository Architecture](#repository-architecture)
- [Developer Onboarding](#developer-onboarding)
- [Environment Configuration](#environment-configuration)
- [API Reference](#api-reference)
- [Database Design](#database-design)
- [Codebase Granular Statistics](#codebase-granular-statistics)
- [Quality & Engineering Practices](#quality--engineering-practices)
- [Documentation Navigation](#documentation-navigation)
- [Contributors & Maintainer](#contributors--maintainer)

---

## Executive Summary

At **KLEF Deemed to be University (KL University)**, **716** Y24 CSE-2 engineering students register each semester for their upcoming courses, pick their subjects across **7 academic buckets**, and rank their preferred faculty members.

Traditional semester registration workflows suffer from recurring operational problems:
- Registration opens, and hundreds of students hit the website at once — pages freeze or time out.
- A student spends 20 minutes carefully picking subjects, only for a dropped connection to wipe out their selections.
- Students accidentally pick a section meant for a different cohort or end up with timetable clashes.
- Nobody knows for sure if their choices were saved, and students have to take phone photos of their screens as proof.

**Academic Registration Portal (Y24 Batch)** replaces that process with a responsive, role-based web application that works smoothly on phones, tablets, and laptops. It guides each student step-by-step through cluster allocation, bucket-based course selection, faculty preference ranking (`L`, `T`, `P`, `S`), and downloadable PDF/PNG proof.

---

## Project at a Glance

| Attribute | Value |
| :--- | :--- |
| **Category** | Academic Course & Faculty Registration Platform |
| **Primary Languages** | JavaScript (ESM / JSX), CSS, Markdown |
| **Frontend** | Next.js `16.4.6` (App Router), React `19.3.1`, Tailwind CSS `v4.0` |
| **Backend** | Next.js Route Handlers (`/portal-api/*`) |
| **Database** | MongoDB Atlas (`mongodb` driver `^7.10.0`) |
| **Authentication** | Signed `httpOnly` session cookies + rate-limited `/portal-api/auth` |
| **Testing** | Node.js built-in test runner (`node --test tests/e2e.test.mjs`) |
| **License** | [MIT License](docs/LICENSE) |

---

## Key Concepts (Zero-Knowledge Guide)

| Term | Plain-English Meaning |
| :--- | :--- |
| **Cluster (`Cluster 1` / `Cluster 2`)** | Your pre-assigned specialization cohort. The portal locks you into your assigned cluster so you cannot accidentally register for the wrong group. |
| **Academic Buckets (7 Buckets)** | Courses are grouped into 7 themed categories. You pick subjects from each bucket while a live counter tracks your total credits. |
| **Course Components (`L`, `T`, `P`, `S`)** | A single course can have **L**ecture, **T**utorial, **P**ractical (Lab), and **S**kill sessions. Different professors may teach different components of the same course. |
| **Faculty Preferences (1st / 2nd / 3rd)** | For each component of your chosen courses, you rank your top 3 preferred professors so the department can allocate seats fairly. |

---

## Product Capabilities & Roles

### Role-Permission Matrix

| Capability | Student | Administrator |
| :--- | :---: | :---: |
| Sign in with 10-digit ID & password/DOB | Yes | Yes |
| View academic overview, counselor & credit summary | Yes | — |
| Verify assigned cohort (`Cluster 1` / `Cluster 2`) | Yes | — |
| Select courses across 7 academic buckets | Yes | — |
| Rank 1st / 2nd / 3rd faculty per `L`, `T`, `P`, `S` | Yes | — |
| Browse Faculty Directory & export PDF / PNG receipt | Yes | — |
| Manage all 716 students, faculty, buckets & courses | — | Yes |
| Audited student password lookup & reset | — | Yes |

---

## How It Works (Student & Admin)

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

## Complete Page Address Map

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

## System Architecture

### 1. High-Level System Architecture

```mermaid
flowchart LR
  U["Students & Admins (Browser)"] -->|"HTTPS / UI"| FE["Next.js 16 + React 19 Frontend"]
  FE -->|"fetch /portal-api/*"| API["Next.js Route Handlers"]
  API -->|"Signed httpOnly Cookie"| AUTH["Session & Rate Limiter"]
  API -->|"CRUD & Queries"| DB[("MongoDB Atlas")]
```

Requests flow from the React 19 client UI to Next.js App Router API handlers (`/portal-api/auth` and `/portal-api/[resource]`), which validate `httpOnly` session cookies, enforce role-based access, and persist records to MongoDB Atlas.

### 2. Student Registration Workflow

```mermaid
flowchart LR
  S1["1. Sign-In (/KLEF/3-2/GBS.php)"] --> S2["2. Academic Overview"]
  S2 --> S3["3. Cluster Cohort (1 or 2)"]
  S3 --> S4["4. Course Selection (7 Buckets)"]
  S4 --> S5["5. Faculty Preferences (L/T/P/S)"]
  S5 --> S6["6. Summary & PNG/PDF Receipt"]
```

### 3. Authentication Lifecycle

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

## Technology Stack

Verified directly from [`package.json`](package.json):

| Layer | Technology | Version | Responsibility |
| :--- | :--- | :--- | :--- |
| **Frontend** | Next.js / React | `16.4.6` / `19.3.1` | App Router, SSR, and interactive client UI |
| **Styling** | Tailwind CSS | `^4.0.0` | Responsive utility-first styling (`@tailwindcss/postcss`) |
| **Icons & Exports** | `lucide-react`, `jspdf`, `html-to-image` | `0.468.0` / `4.2.1` / `1.11.13` | UI icons, PDF Faculty Directory, PNG Preference Receipt |
| **Backend** | Next.js Route Handlers | `16.4.6` | REST endpoints under `/portal-api/*` |
| **Database** | MongoDB (`mongodb`) | `^7.10.0` | Persistent storage for students, faculty, buckets, courses, registrations |
| **Tooling & QA** | `oxfmt`, `node --test` | `^0.73.0` / Node 20+ | Code formatting and end-to-end testing |

---

## Repository Architecture

```text
Academic-Registration-Portal-Y24/
├── src/
│   ├── app/(frontend)/          # Next.js App Router pages, styles, and /portal-api/* routes
│   ├── lib/                     # MongoDB client, auth, rate-limiting, catalogue & record helpers
│   └── portal/                  # React UI components, student pages, admin pages, and utils
├── docs/                        # Architecture, design, logic, API, DB, and user guides
├── public/assets/               # Static images and logos (including klef-logo-readme.png)
├── scripts/                     # Utility scripts (count-code.mjs, migrate-to-atlas.mjs)
├── tests/                       # End-to-end test suite (e2e.test.mjs)
├── .env.example                 # Environment variable template
└── package.json                 # Dependencies and npm scripts
```

---

## Developer Onboarding

**Prerequisites:** [Node.js](https://nodejs.org/) `>= 20.0.0` and [Git](https://git-scm.com/).

```bash
# 1. Clone the repository
git clone https://github.com/BhaanuG/Academic-Registration-Portal-Y24.git
cd "Academic-Registration-Portal-Y24"

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local

# 4. Start the development server (http://localhost:3000)
npm run dev
```

**Verification & Build Commands:**
- `npm test` — Runs `node --test tests/e2e.test.mjs`
- `npm run format` — Formats codebase with `oxfmt`
- `npm run build` — Builds the Next.js production bundle
- `npm start` — Starts the production server
- `npm run count` — Runs `scripts/count-code.mjs`

---

## Environment Configuration

Verified from [`.env.example`](.env.example). Never commit `.env.local`.

| Variable | Purpose | Required | Example |
| :--- | :--- | :--- | :--- |
| `MONGODB_URI` | MongoDB Atlas connection string | Yes | `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/` |
| `MONGODB_DB` | MongoDB database name | Yes | `academic_registration` |
| `SESSION_SECRET` | Secret key for signing `httpOnly` session cookies | Yes | `<64-char-hex-string>` |
| `TURSO_DATABASE_URL` | Legacy Turso DB URL (only for `npm run migrate`) | No | `libsql://...` |
| `TURSO_AUTH_TOKEN` | Legacy Turso auth token (only for `npm run migrate`) | No | `<token>` |

---

## API Reference

Verified from `src/app/(frontend)/portal-api/`:

| Method | Endpoint | Auth / Role | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/portal-api/auth` | Optional | Returns current user + portal state (`{ user: null }` if signed out) |
| `POST` | `/portal-api/auth` | Public (rate-limited) | Validates 10-digit ID + password, sets `httpOnly` cookie |
| `PUT` | `/portal-api/auth` | Authenticated | Updates current user's password |
| `DELETE` | `/portal-api/auth` | Optional | Clears session cookie (logout) |
| `GET` | `/portal-api/[resource]` | Admin | Lists `students`, `faculty`, `buckets`, `courses`, `admins`, `registrations`, `imports`, or audited student password (`?id=`) |
| `POST` / `PUT` / `DELETE` | `/portal-api/[resource]` | Admin (or Student for own registration) | Creates, updates, or deletes records in MongoDB |

---

## Database Design

The application uses **MongoDB Atlas** with collections for `students`, `admins`, `faculty`, `buckets`, `courses`, `registrations`, `imports`, and `password_views` (audit log for admin password lookups). See [Database Documentation](docs/DATABASE.md) for full schema details.

---

## Codebase Granular Statistics

Measured reproducibly across all **137** `git ls-files` tracked files (**131** text files + **6** binary assets) across **24** directories (excluding `node_modules/`, `.next/`, and `.git/`):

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
5. `AGENTS.md` — `25,263` bytes (`496` lines)

*Counting methodology: Computed via Python over `git ls-files` UTF-8 text files. Blank lines have no non-whitespace characters; `/* ... */`, `//`, and `#` lines are classified as comments for their respective languages; words are whitespace-delimited tokens; binary assets (`.png`, etc.) are excluded from text counts.*

---

## Quality & Engineering Practices

- **Testing:** End-to-end suite in `tests/e2e.test.mjs` (`npm test`).
- **Formatting:** Automated formatting via `oxfmt` (`npm run format`).
- **Security:** `httpOnly` signed session cookies, rate-limited login (`limitPasswordCheck`), role-based API guards (`requireAccount('admin')`), and audited password lookups (`password_views`).

---

## Documentation Navigation

- **Getting Started:** [Student Guide](docs/STUDENT_GUIDE.md) &bull; [Admin Guide](docs/ADMIN_GUIDE.md)
- **Technical Architecture:** [Architecture](docs/ARCHITECTURE.md) &bull; [Design](docs/DESIGN.md) &bull; [Logic](docs/LOGIC.md) &bull; [Database](docs/DATABASE.md)
- **Developer Reference:** [API Reference](docs/API.md) &bull; [Testing](docs/TESTING.md) &bull; [Deployment](docs/DEPLOYMENT.md)
- **Community & Governance:** [Contributing](docs/CONTRIBUTING.md) &bull; [Code of Conduct](docs/CODE_OF_CONDUCT.md) &bull; [Security](docs/SECURITY.md) &bull; [Accessibility](docs/ACCESSIBILITY.md) &bull; [MIT License](docs/LICENSE)

---

## Contributors & Maintainer

- **Lead Author & Maintainer:** [**BhaanuG** (G. Bhaanu Sai)](https://github.com/BhaanuG) — Architecture, Student Portal, Admin Console, Auth & Deployment (`Bhaanugali@gmail.com` / `2400030952@kluniversity.in`)
- **Contributor:** [**Akhilpanvi**](https://github.com/Akhilpanvi) — Security & Database (DB) Management
