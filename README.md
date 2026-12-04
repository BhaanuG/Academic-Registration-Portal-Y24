# KLEF Academic Registration Portal (Y24)

Academic Registration Portal for **Koneru Lakshmaiah Education Foundation (KLEF)** — Y24 Batch, built with **Next.js 16 (App Router + Turbopack)**, **React 19**, **Tailwind CSS v4**, and **Turso (libSQL)** for zero-hardcoded-data, server-authenticated academic registration and administration.

## Documentation

- [Architecture & Database Guide](docs/ARCHITECTURE.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Security Policy](SECURITY.md)
- [Accessibility Statement](ACCESSIBILITY.md)
- [License (MIT)](LICENSE)

## Key Features

- **Student Portal**: Academic Overview, Cluster Selection, Course Selection, Faculty Preferences, Faculty Directory, My Preferences, and My Profile (with SHA-256 password management).
- **Administrator Workspace**: Dashboard, Students Management (716 students), Faculty Allocations (Cluster 1 & Cluster 2), Course Buckets, Course Catalog, Reset Password (with Admin-only **Login to Student ID** lookup), and Administrator My Profile.
- **Turso SQL Backend**: All student, faculty, bucket, course, admin, and preference records live in Turso (`@libsql/client`), queried only after authentication.
- **Hardened Auth**: HS256 JWT `httpOnly` session cookies (`klef_portal_session`), parameterized SQL queries, login rate limiting (`429`), and role-based API enforcement (`401`/`403`).

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env.local` (never commit):
   ```env
   TURSO_DATABASE_URL=libsql://<your-db>.turso.io
   TURSO_AUTH_TOKEN=<your-token>
   SESSION_SECRET=<random-32+-char-secret>
   ```
3. Run locally:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## Codebase Granular Character, Word, File & Line Counts

Measured across all **111** tracked repository files (**106** text files + **5** binary assets) prior to adding this documentation pass:

- **Total Tracked Files**: 111 (106 text files)
- **Total Lines**: 26,890
- **Total Words**: 69,480
- **Total Characters**: 805,654

| File Type | Files | Lines | Words | Characters |
| --- | ---: | ---: | ---: | ---: |
| `.jsx` | 39 | 7,105 | 19,663 | 274,843 |
| `.css` | 18 | 13,184 | 26,506 | 269,115 |
| `.js` | 24 | 1,819 | 8,930 | 74,251 |
| `.mjs` | 5 | 697 | 4,124 | 36,835 |
| `.json` | 8 | 3,359 | 5,916 | 116,060 |
| `.md` | 1 | 497 | 3,550 | 25,254 |
| Other config/scripts | 11 | 229 | 791 | 9,296 |
