<div align="center">

<a href="https://github.com/BhaanuG/Academic-Registration-Portal-Y24">
  <img src="public/assets/klef-logo-readme.png" alt="KLEF University Logo" width="320" />
</a>

# Academic Registration Portal (Y24 Batch)

**Course Registration, Bucket Selection, and Faculty Preference Platform for KLEF CSE-2**

<p align="center">
  <a href="#executive-summary">Overview</a> &bull;
  <a href="#system-architecture">Architecture</a> &bull;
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
- [Product Capabilities & Roles](#product-capabilities--roles)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Repository Architecture](#repository-architecture)
- [Developer Onboarding](#developer-onboarding)
- [Environment Configuration](#environment-configuration)
- [API Reference](#api-reference)
- [Database Design](#database-design)
- [Codebase Statistics](#codebase-statistics)
- [Quality & Engineering Practices](#quality--engineering-practices)
- [Documentation Navigation](#documentation-navigation)
- [Contributors & Maintainer](#contributors--maintainer)

---

## Executive Summary

**Academic Registration Portal (Y24 Batch)** is a full-stack web application built for **716** CSE-2 undergraduate students and department administrators at **KLEF Deemed to be University (KL University)**.

It replaces manual, error-prone semester registration with a guided, role-based workflow: students authenticate with their 10-digit University ID, verify their assigned cohort (`Cluster 1` or `Cluster 2`), select courses across **7 academic buckets** with live credit tracking, rank their **1st, 2nd, and 3rd choice faculty** per teaching component (`L`, `T`, `P`, `S`), and export official PDF/PNG receipts. Administrators manage student records, faculty component allocations, bucket rules, course catalogs, and audited password resets from a dedicated console.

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
| **License** | [MIT License](LICENSE) |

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

## Codebase Statistics

Measured reproducibly across all **137** `git ls-files` tracked files (**131** text files + **6** binary assets) across **24** directories (excluding `node_modules/`, `.next/`, and `.git/`):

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

## Quality & Engineering Practices

- **Testing:** End-to-end suite in `tests/e2e.test.mjs` (`npm test`).
- **Formatting:** Automated formatting via `oxfmt` (`npm run format`).
- **Security:** `httpOnly` signed session cookies, rate-limited login (`limitPasswordCheck`), role-based API guards (`requireAccount('admin')`), and audited password lookups (`password_views`).

---

## Documentation Navigation

- **Getting Started:** [Student Guide](docs/STUDENT_GUIDE.md) &bull; [Admin Guide](docs/ADMIN_GUIDE.md)
- **Technical Architecture:** [Architecture](docs/ARCHITECTURE.md) &bull; [Design](docs/DESIGN.md) &bull; [Logic](docs/LOGIC.md) &bull; [Database](docs/DATABASE.md)
- **Developer Reference:** [API Reference](docs/API.md) &bull; [Testing](docs/TESTING.md) &bull; [Deployment](docs/DEPLOYMENT.md)
- **Community & Governance:** [Contributing](CONTRIBUTING.md) &bull; [Code of Conduct](CODE_OF_CONDUCT.md) &bull; [Security](SECURITY.md) &bull; [Accessibility](ACCESSIBILITY.md) &bull; [MIT License](LICENSE)

---

## Contributors & Maintainer

- **Lead Author & Maintainer:** [**BhaanuG** (G. Bhaanu Sai)](https://github.com/BhaanuG) — Architecture, Student Portal, Admin Console, Auth & Deployment (`Bhaanugali@gmail.com` / `2400030952@kluniversity.in`)
- **Contributor:** [**Akhilpanvi**](https://github.com/Akhilpanvi) — Security & Database (DB) Management
