<div align="center">

<a href="https://github.com/BhaanuG/Academic-Registration-Portal-Y24">
  <img src="public/assets/klef-logo-readme.png" alt="KLEF University Logo" width="340" />
</a>

# Academic Registration Portal (Y24 Batch)

### Course Registration and Faculty Preference Platform
**KLEF Deemed to be University (KL University)**  
*Department of Computer Science & Engineering (CSE-2)*

<p align="center">
  <b>Built by <a href="mailto:Bhaanugali@gmail.com">Bhaanu G (G. Bhaanu Sai)</a></b><br/>
  <code>Student ID / Reg No: 2400030952</code> &bull; 
  <a href="mailto:Bhaanugali@gmail.com">Bhaanugali@gmail.com</a> &bull; 
  <a href="mailto:2400030952@kluniversity.in">2400030952@kluniversity.in</a> &bull; 
  <a href="https://github.com/BhaanuG/Academic-Registration-Portal-Y24">GitHub Repository</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.4.6-black?style=flat-square&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19.3.1-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Tailwind-v4.0-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas%207.10-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="MIT License" />
</p>

</div>

---

## Table of Contents

- [What is this project?](#what-is-this-project)
- [Key Concepts (Zero-Knowledge Guide)](#key-concepts-zero-knowledge-guide)
- [Technology Stack](#technology-stack)
- [System Architecture & Diagrams](#system-architecture--diagrams)
- [How It Works (Student & Admin)](#how-it-works-student--admin)
- [Complete Page Address Map](#complete-page-address-map)
- [API Endpoints](#api-endpoints)
- [Environment Variables](#environment-variables)
- [Installation, Setup & Testing](#installation-setup--testing)
- [Project Directory Structure](#project-directory-structure)
- [Codebase Granular Statistics](#codebase-granular-statistics)
- [Contributors & Author](#contributors--author)
- [Governance & Documentation](#governance--documentation)

---

## What is this project?

At **KL University**, **716** Y24 CSE-2 engineering students register each semester for their upcoming courses, pick their subjects across **7 academic buckets**, and rank their preferred faculty members.

If you have ever been through university course registration, you know how messy it usually is:
- Registration opens, and hundreds of students hit the website at once — pages freeze or time out.
- A student spends 20 minutes carefully picking subjects, only for a dropped connection to wipe out their selections.
- Students accidentally pick a section meant for a different cohort or end up with timetable clashes.
- Nobody knows for sure if their choices were saved, and students have to take phone photos of their screens as proof.

I designed and built this portal to completely replace that messy process with a clean, dependable web app that works smoothly on phones, tablets, and laptops. It guides each student step-by-step through cluster allocation, bucket-based course selection, faculty preference ranking (`L`, `T`, `P`, `S`), and downloadable PDF/PNG proof.

---

## Key Concepts (Zero-Knowledge Guide)

| Term | Plain-English Meaning |
| :--- | :--- |
| **Cluster (`Cluster 1` / `Cluster 2`)** | Your pre-assigned specialization cohort. The portal locks you into your assigned cluster so you cannot accidentally register for the wrong group. |
| **Academic Buckets (7 Buckets)** | Courses are grouped into 7 themed categories. You pick subjects from each bucket while a live counter tracks your total credits. |
| **Course Components (`L`, `T`, `P`, `S`)** | A single course can have **L**ecture, **T**utorial, **P**ractical (Lab), and **S**kill sessions. Different professors may teach different components of the same course. |
| **Faculty Preferences (1st / 2nd / 3rd)** | For each component of your chosen courses, you rank your top 3 preferred professors so the department can allocate seats fairly. |

---

## Technology Stack

Verified directly from [`package.json`](package.json):

| Category | Technology | Version | Actual Usage in This Project |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js | `^16.4.6` | App Router, SSR, and `/portal-api/*` backend route handlers |
| **UI Library** | React / React DOM | `19.3.1` | Interactive client pages, modals, and live credit/preference state |
| **Styling** | Tailwind CSS | `^4.0.0` | Responsive utility-first styling via `@tailwindcss/postcss` |
| **Database** | MongoDB (`mongodb`) | `^7.10.0` | Stores students, faculty, buckets, courses, registrations, and audit logs |
| **Icons** | Lucide React | `^0.468.0` | UI icons across student and admin dashboards |
| **PDF Export** | `jspdf` + `jspdf-autotable` | `^4.2.1` / `^5.0.9` | Generates downloadable PDF Faculty Directory |
| **Image Export** | `html-to-image` | `1.11.13` | Generates downloadable PNG Preference Receipt |
| **Testing** | Node.js Test Runner | `node --test` | End-to-end test suite in `tests/e2e.test.mjs` |
| **Formatter** | `oxfmt` | `^0.73.0` | Code formatting via `npm run format` |

---

## System Architecture & Diagrams

### 1. High-Level System Architecture

```mermaid
flowchart LR
  U["Students & Admins (Browser)"] -->|"HTTPS / UI"| FE["Next.js 16 + React 19 Frontend"]
  FE -->|"fetch /portal-api/*"| API["Next.js Route Handlers"]
  API -->|"Signed httpOnly Cookie"| AUTH["Session & Rate Limiter"]
  API -->|"CRUD & Queries"| DB[("MongoDB Atlas")]
```

### 2. Student Registration Workflow

```mermaid
flowchart LR
  S1["1. Sign-In (/KLEF/3-2/GBS.php)"] --> S2["2. Academic Overview"]
  S2 --> S3["3. Cluster Cohort (1 or 2)"]
  S3 --> S4["4. Course Selection (7 Buckets)"]
  S4 --> S5["5. Faculty Preferences (L/T/P/S)"]
  S5 --> S6["6. Summary & PNG/PDF Receipt"]
```

### 3. Authentication Flow

```mermaid
sequenceDiagram
  participant User as Student / Admin
  participant UI as Sign-In Page
  participant API as POST /portal-api/auth
  participant DB as MongoDB Atlas
  User->>UI: Enter 10-digit ID & Password/DOB
  UI->>API: POST { username, password }
  API->>DB: Rate-limit check + findOne(admins/students)
  API->>API: verifyPassword()
  API-->>UI: Set httpOnly Session Cookie + Portal Data
```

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

## API Endpoints

Verified from `src/app/(frontend)/portal-api/`:

| Method | Endpoint | Authentication | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/portal-api/auth` | Optional session | Returns current user + portal state (`{ user: null }` if signed out) |
| `POST` | `/portal-api/auth` | Public (rate-limited) | Validates 10-digit ID + password, sets `httpOnly` session cookie |
| `PUT` | `/portal-api/auth` | Authenticated | Changes current user's password |
| `DELETE` | `/portal-api/auth` | Optional | Ends session (logout) |
| `GET` | `/portal-api/[resource]` | Admin | Lists `students`, `faculty`, `buckets`, `courses`, `admins`, `registrations`, `imports`, or single student password (audited) |
| `POST` / `PUT` / `DELETE` | `/portal-api/[resource]` | Admin (or Student for own registration) | Creates, updates, or deletes records in MongoDB |

---

## Environment Variables

Verified from [`.env.example`](.env.example). Copy `.env.example` to `.env.local` and fill in your values (never commit `.env.local`):

| Variable | Purpose | Required | Example |
| :--- | :--- | :--- | :--- |
| `MONGODB_URI` | MongoDB Atlas connection string | Yes | `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/` |
| `MONGODB_DB` | MongoDB database name | Yes | `academic_registration` |
| `SESSION_SECRET` | Secret key for signing session cookies | Yes | `<64-char-hex-string>` |
| `TURSO_DATABASE_URL` | Legacy Turso DB URL (only for `npm run migrate`) | No | `libsql://...` |
| `TURSO_AUTH_TOKEN` | Legacy Turso auth token (only for `npm run migrate`) | No | `<token>` |

---

## Installation, Setup & Testing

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

**Other Verified Scripts (`package.json`):**
- `npm run build` — Builds the Next.js production bundle.
- `npm start` — Starts the production server.
- `npm test` — Runs the end-to-end test suite (`node --test tests/e2e.test.mjs`).
- `npm run format` — Formats code with `oxfmt`.
- `npm run count` — Runs `scripts/count-code.mjs`.

---

## Project Directory Structure

```text
Academic-Registration-Portal-Y24/
├── src/
│   ├── app/(frontend)/          # Next.js App Router pages, styles, and /portal-api/* routes
│   ├── lib/                     # Database (MongoDB), auth, rate-limiting, catalogue & record helpers
│   └── portal/                  # React UI components, student pages, admin pages, and utils
├── docs/                        # Architecture, design, and logic documentation
├── public/assets/               # Static images and logos (including klef-logo-readme.png)
├── scripts/                     # Utility scripts (code counter, Atlas migration)
├── tests/                       # End-to-end test suite (e2e.test.mjs)
├── .env.example                 # Environment variable template
└── package.json                 # Dependencies and npm scripts
```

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

## Contributors & Author

- **Lead Author & Maintainer:** [**BhaanuG** (G. Bhaanu Sai)](https://github.com/BhaanuG) — Architecture, Student Portal, Admin Console, Auth & Deployment
- **Contributor:** [**Akhilpanvi**](https://github.com/Akhilpanvi) — Security & Database (DB) Management

---

## Governance & Documentation

- [Architecture Documentation](docs/ARCHITECTURE.md)
- [Design Documentation](docs/DESIGN.md)
- [Logic Documentation](docs/LOGIC.md)
- [API Documentation](docs/API.md)
- [Database Documentation](docs/DATABASE.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Testing Guide](docs/TESTING.md)
- [Student Guide](docs/STUDENT_GUIDE.md)
- [Admin Guide](docs/ADMIN_GUIDE.md)
- [MIT License](LICENSE)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)
- [Accessibility Statement](ACCESSIBILITY.md)
