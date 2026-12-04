# Contributing to KLEF Academic Registration Portal (Y24)

Thank you for contributing!

## Workflow

1. Fork the repository and create a feature branch from `main`.
2. Install dependencies with `npm install`.
3. Never commit `.env.local`, database dumps, or hardcoded student/faculty/admin credentials.
4. Keep all database queries parameterized via `@libsql/client`.
5. Run `npm run build` before opening a pull request to verify zero build or bundling errors.

## Pull Request Checklist

- Changes are focused and follow existing JSX/Tailwind conventions.
- No `localStorage` or `sessionStorage` usage is introduced.
- All `/portal-api/*` routes enforce `getPortalUser()` and appropriate role checks.
