# Security Policy

## Supported Versions

| Version / Branch | Supported |
| :--- | :--- |
| `main` (Y24 Production) | Yes |

## Security Practices (Verified in Codebase)

- **Session Management:** Authentication (`/portal-api/auth`) issues signed `httpOnly` session cookies (`startSession` / `endSession` in `src/lib/portal-auth.js`).
- **Rate Limiting:** Login and password-check endpoints apply rate limiting (`limitPasswordCheck` in `src/lib/rate-limit.js`).
- **Role-Based Access Control:** Admin endpoints (`/portal-api/[resource]`) enforce `requireAccount('admin')`, separating Student and Administrator capabilities.
- **Audit Logging:** Admin student-password lookups are recorded in the `password_views` MongoDB collection before returning data.
- **Environment & Secret Hygiene:** Secrets (`MONGODB_URI`, `SESSION_SECRET`, `TURSO_AUTH_TOKEN`) are loaded from environment variables (`.env.local`, gitignored) and never committed to source control.

## Known Limitations

- Passwordless/OAuth SSO is not implemented; authentication relies on 10-digit ID + password/DOB.
- Automated dependency vulnerability scanning (e.g., Dependabot) is not currently configured in `.github/`.

## Reporting a Vulnerability

If you discover a security vulnerability, please **do not** open a public GitHub issue. Report it privately to the maintainer:

- **Email:** [Bhaanugali@gmail.com](mailto:Bhaanugali@gmail.com) / [2400030952@kluniversity.in](mailto:2400030952@kluniversity.in)

Please include a description of the issue, affected routes or files, and steps to reproduce. We will acknowledge your report and work on a fix promptly.
