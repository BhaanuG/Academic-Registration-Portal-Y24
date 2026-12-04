# Architecture & Database Guide

## Stack

- **Frontend**: Next.js 16.4.6 (App Router + Turbopack), React 19, Tailwind CSS v4, Lucide Icons, `react-router`.
- **Backend / API**: Next.js Route Handlers (`src/app/(frontend)/portal-api/auth/route.js` and `src/app/(frontend)/portal-api/[resource]/route.js`).
- **Database**: Turso (libSQL) via `@libsql/client`, co-located in Vercel `bom1` (Mumbai) with Turso `aws-ap-south-1`.

## Turso SQL Tables

- `students`: 716 enrolled student records (`username`, `name`, `department`, `specialization`, `cluster`, `batch`, `year`, `gender`, `date_of_birth`, `residency_status`, `parent_name`, `parent_phone`, `university_email`, `mobile_number`, `password_hash`, `counselor_json`).
- `faculty`: 12 faculty records (`id`, `name`, `designation`, `department`, `section`, `components_json`, `subjects_json`).
- `buckets`: 7 course buckets (`id`, `short`, `title`, `subjects_json`).
- `admins`: Administrator accounts (`username`, `password_hash`).
- `portal_kv`: Runtime key-value store for preferences, password hashes, and admin edits.
- `dob_overrides`: Admin-issued student Date of Birth resets.

## Authentication & Hydration Flow

1. `Login.jsx` queries `GET /portal-api/auth?checkId=<10-digit-id>` to determine `admin` vs `student` role.
2. `POST /portal-api/auth` verifies credentials against Turso `admins` or `students` and sets the `httpOnly` HS256 JWT cookie (`klef_portal_session`).
3. `AuthContext.jsx` calls `GET /portal-api/auth?bootstrap=1` once to hydrate `studentData.js` and `academicData.js` in a single round-trip.
4. `api.js` syncs runtime updates via `BroadcastChannel` (same-browser tabs) and `15s` visibility-aware polling.
