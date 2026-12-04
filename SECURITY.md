# Security Policy

## Supported Versions

Only the `main` branch is actively maintained and deployed.

## Security Architecture

- **Database**: All student, faculty, bucket, course, and admin records are stored in **Turso (libSQL)** using parameterized queries (`?` placeholders) to prevent SQL injection.
- **Authentication**: Sessions use `httpOnly`, `SameSite=Lax`, **HS256 JWT** cookies (`klef_portal_session`) signed with `SESSION_SECRET`.
- **Rate Limiting**: `POST /portal-api/auth` enforces brute-force rate limiting (`429` after 10 failed attempts in 5 minutes per IP/username).
- **Authorization**: `/portal-api/[resource]` and privileged `/portal-api/auth` actions enforce `getPortalUser()` (`401`) and `admin` role checks (`403`).

## Reporting a Vulnerability

Do **not** open a public GitHub issue for security vulnerabilities. Email **Bhaanugali@gmail.com** with steps to reproduce and impact details.
