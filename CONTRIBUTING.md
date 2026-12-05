# Contributing to Academic Registration Portal (Y24 Batch)

Thank you for your interest in contributing to the **Academic Registration Portal (Y24 Batch)**! Whether you are fixing a bug, improving documentation, or proposing a feature, your help is welcome.

## Prerequisites

- **Node.js:** `>= 20.0.0` (as specified in `package.json`)
- **Git:** Latest stable version
- **MongoDB Atlas:** Connection string for local development

## Local Development Setup

1. **Fork and clone** the repository:
   ```bash
   git clone https://github.com/BhaanuG/Academic-Registration-Portal-Y24.git
   cd "Academic-Registration-Portal-Y24"
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in `MONGODB_URI`, `MONGODB_DB`, and `SESSION_SECRET`:
   ```bash
   cp .env.example .env.local
   ```
4. **Start the development server:**
   ```bash
   npm run dev
   ```
   The application runs at `http://localhost:3000`.

## Repository Structure

- `src/app/(frontend)/` — Next.js App Router pages, styles, and `/portal-api/*` route handlers
- `src/lib/` — MongoDB connection, authentication, rate limiting, catalogue, and record helpers
- `src/portal/` — React UI components, student pages, admin pages, and utilities
- `docs/` — Architecture (`ARCHITECTURE.md`), design (`DESIGN.md`), and logic (`LOGIC.md`)
- `tests/` — End-to-end test suite (`e2e.test.mjs`)
- `scripts/` — Utility scripts (`count-code.mjs`, `migrate-to-atlas.mjs`)

## Branch & Commit Conventions

- **Branches:** Use descriptive names such as `feat/short-name`, `fix/short-name`, or `docs/short-name`.
- **Commits:** Use clear, concise commit messages (e.g., `feat: add bucket filter`, `fix: handle empty faculty list`, `docs: update README`).

## Coding Standards, Formatting & Testing

- **Formatting:** Run `npm run format` (uses `oxfmt`) before committing.
- **Testing:** Run `npm test` (`node --test tests/e2e.test.mjs`) to verify end-to-end behavior.
- **Build Check:** Run `npm run build` to ensure the Next.js production build succeeds without errors.
- **Data Privacy:** Never commit `.env.local`, secrets, API keys, or real student/faculty personal data.

## Bug Reports & Feature Requests

- **Bugs:** Open a GitHub Issue with a clear title, steps to reproduce, expected vs. actual behavior, and screenshots/logs if applicable.
- **Features:** Open a GitHub Issue describing the problem you are solving and your proposed approach before writing large changes.

## Pull Request & Code Review Process

1. Ensure `npm run format`, `npm test`, and `npm run build` pass locally.
2. Keep pull requests focused on a single concern and update documentation if behavior changes.
3. All contributors must follow our [Code of Conduct](CODE_OF_CONDUCT.md).
