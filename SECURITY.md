# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `main` (Y24 Production) | Yes |

## Security Practices

- Authentication uses signed `HS256` JWT session cookies (`httpOnly`, `sameSite`).
- Role-based access control separates **Student**, **Faculty**, and **Admin** routes and API endpoints.
- Sensitive credentials and secrets are stored in environment variables and are never committed to the repository.

## Reporting a Vulnerability

If you discover a security vulnerability in this portal, please **do not** open a public GitHub issue. Instead, report it privately to the maintainer:

- **Email:** [Bhaanugali@gmail.com](mailto:Bhaanugali@gmail.com) / [2400030952@kluniversity.in](mailto:2400030952@kluniversity.in)

Please include a description of the issue and steps to reproduce it. We will acknowledge your report and work on a fix promptly.
