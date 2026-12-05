# KLEF Academic Registration Portal (Y24 · CSE-2)

A planning portal for the Y24 batch of **CSE-2, Koneru Lakshmaiah Education Foundation (KL University)**. Students choose their semester subjects and rank the lecturers they would like, and the department sees everyone's choices in one place **before the official registration in ERP**.

> This portal does not register anyone. The real registration happens in the university ERP. What students choose here is a projection they can refer to when ERP opens.

**Live portal:** <https://y24cse2registrations.klef.me/3-2/GBS.php>

## Documents

| Read this | For |
| --- | --- |
| [Student guide](docs/STUDENT_GUIDE.md) | Signing in and making your choices |
| [Administrator guide](docs/ADMIN_GUIDE.md) | Managing students, faculty, courses, imports, exports and passwords |
| [Architecture](docs/ARCHITECTURE.md) | How the parts fit together, and a map of the source code |
| [Logic](docs/LOGIC.md) | Every rule: passwords, choices, saving, sections, import and export |
| [Design](docs/DESIGN.md) | Colours, type, layout, screen sizes and components |
| [API reference](docs/API.md) | Every endpoint, who may call it and what it returns |
| [Database](docs/DATABASE.md) | Every collection and field |
| [Deployment](docs/DEPLOYMENT.md) | Vercel, MongoDB Atlas, environment variables, problems and fixes |
| [Testing](docs/TESTING.md) | Running the tests and what they cover |
| [Contributing](docs/CONTRIBUTING.md) | Setting up, conventions and pull requests |
| [Security policy](docs/SECURITY.md) | How accounts and data are protected, and reporting a problem |
| [Accessibility](docs/ACCESSIBILITY.md) | What is supported and known gaps |
| [Code of conduct](docs/CODE_OF_CONDUCT.md) | How we treat each other |
| [License](LICENSE) | MIT |

## What it does

### For students

| Page | What it is for |
| --- | --- |
| Academic Overview | Enrolment details, faculty counselor and progress |
| Cluster Selection | Shows the cluster set by the student's specialization. It cannot be changed. |
| Course Selection | One course from each bucket, with a running credit total |
| Faculty Preferences | Three lecturers in order of preference per course, then sub-sections (A, B, C) for tutorial, practical and skill |
| Faculty Directory | Who teaches what, with search, filters and a PDF download |
| My Preference | All choices on one page, with a PNG download |
| My Profile | Personal details and changing the password |

Choices save by themselves. If the portal is open in two tabs, an older tab cannot overwrite newer choices. If a chosen course or lecturer is later removed, that choice becomes *pending* and the student chooses again.

### For administrators

| Page | What it is for |
| --- | --- |
| Dashboard | Totals, which admins are online, bulk export and import, import history |
| Students, Faculty, Course Buckets, Course Catalog | Search, filter, add, edit and delete records |
| Reset Password | Put a student back on their first password, or look up a student's sign-in details |
| Admin Accounts | Add, edit, reset and remove administrators |
| My Profile | The admin's own details and password |

## Technology

| Part | Used |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Turbopack) and React 19 |
| Pages inside the portal | React Router 7, as a single-page app |
| Styling | Tailwind CSS 4 and the portal's own stylesheets |
| Database | MongoDB Atlas, with the official `mongodb` driver |
| Sign-in | Signed `httpOnly` cookies and scrypt password hashes, using only Node's built-in `crypto` |
| Downloads | jsPDF (PDF) and html-to-image (PNG); CSV needs no library |
| Hosting | Vercel, in the Mumbai region (`bom1`), next to the database |

## Run it on your computer

You need **Node.js 20 or newer** and a MongoDB database: a free Atlas cluster, or MongoDB installed locally.

```bash
git clone https://github.com/BhaanuG/Academic-Registration-Portal-Y24.git
cd Academic-Registration-Portal-Y24
npm install
cp .env.example .env      # then fill it in
npm run dev               # http://localhost:3000
```

| Variable | Needed | What it is |
| --- | --- | --- |
| `MONGODB_URI` | Yes | The connection string from Atlas. **No quotes around it in Vercel.** |
| `MONGODB_DB` | No | Database name. Default: `academic_registration` |
| `SESSION_SECRET` | Yes | At least 32 random characters: `openssl rand -hex 32` |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | No | Only for the one-time move from the old database |

An empty database has no accounts. [Deployment](docs/DEPLOYMENT.md#the-first-administrator) shows how to create the first administrator. Use invented data while developing, never real student records.

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Runs the production build |
| `npm test` | API tests against a temporary database ([details](docs/TESTING.md)) |
| `npm run count` | Updates the counts at the end of this page |
| `npm run migrate` | One-time copy from the old Turso database |
| `node --env-file=.env scripts/reset-admin.mjs <admin ID>` | New password for an administrator who is locked out |

## Project layout

```text
├── docs/                     Documentation
├── public/                   Logos, icon and the preview image for shared links
├── scripts/                  Migration, admin password reset, code counts
├── src/
│   ├── app/(frontend)/       Next.js: page shell, stylesheets and the API
│   │   └── portal-api/       auth/route.js and [resource]/route.js
│   ├── lib/                  Server code: database, sessions, passwords, rate limits, validation
│   └── portal/               The portal itself
│       ├── app/              Routes
│       ├── components/       Shared parts: dropdowns, dialogs, header, footer
│       ├── context/          Who is signed in
│       ├── pages/            Student pages, and admin pages in pages/admin/
│       ├── services/         Loading and saving data, PDF export
│       └── utils/            Addresses and validation rules
├── tests/                    API tests
└── vercel.json               Keeps the server in Mumbai. Do not delete it.
```

[Architecture](docs/ARCHITECTURE.md#source-map) describes the files one by one.

## Security in short

- Every page of data needs a signed-in account, and every admin action is checked on the server.
- Passwords are stored as salted scrypt hashes. **Administrators can also see the password a student chose**, from a separate encrypted copy; students are told so where they change it.
- Sign-ins and requests are limited per account and per network.
- Student data never belongs in this repository.

Found a problem? Please report it [privately](docs/SECURITY.md#reporting-a-problem), not as a public issue.

## Codebase Granular Character, Word, File & Line Counts

Counted by `npm run count`. Words are separated by spaces or line breaks; characters include both.

<!-- counts:start -->

**131 files** are tracked besides this README: 127 text files and 4 images.

| Total | Files | Lines | Words | Characters |
| --- | ---: | ---: | ---: | ---: |
| All text files | 127 | 28,765 | 82,559 | 877,133 |
| Without the generated `package-lock.json` | 126 | 25,520 | 76,835 | 766,685 |

### By area

| Area | Files | Lines | Words | Characters |
| --- | ---: | ---: | ---: | ---: |
| Pages and components (`src/portal`) | 50 | 8,109 | 24,895 | 312,298 |
| Styles (`src/app/**/*.css`) | 18 | 13,461 | 27,214 | 269,205 |
| API and page shell (`src/app`) | 8 | 617 | 3,301 | 27,259 |
| Server library (`src/lib`) | 8 | 594 | 2,773 | 22,920 |
| Tests (`tests`) | 1 | 511 | 3,443 | 30,265 |
| Scripts (`scripts`) | 3 | 243 | 1,299 | 11,210 |
| Documentation (`docs`) | 13 | 1,071 | 9,044 | 54,009 |
| `package-lock.json` (generated) | 1 | 3,245 | 5,724 | 110,448 |
| Configuration and other | 25 | 914 | 4,866 | 39,519 |

### By file type

| Type | Files | Lines | Words | Characters |
| --- | ---: | ---: | ---: | ---: |
| `.jsx` | 42 | 7,441 | 21,456 | 285,279 |
| `.js` | 25 | 1,888 | 9,541 | 77,423 |
| `.css` | 18 | 13,461 | 27,214 | 269,205 |
| `.md` | 14 | 1,567 | 12,594 | 79,263 |
| `no extension` | 10 | 227 | 916 | 9,935 |
| `.json` | 9 | 3,355 | 5,923 | 112,838 |
| `.mjs` | 6 | 811 | 4,864 | 42,667 |
| `.example` | 1 | 9 | 38 | 344 |
| `.ico` | 1 | 3 | 6 | 131 |
| `.toml` | 1 | 3 | 7 | 48 |

<details>
<summary><strong>Every file</strong></summary>

| File | Lines | Words | Characters |
| --- | ---: | ---: | ---: |
| `.env.example` | 9 | 38 | 344 |
| `.figma/make/analyze-routes` | 4 | 9 | 70 |
| `.figma/make/deploy` | 6 | 15 | 117 |
| `.figma/make/deploy-preview` | 6 | 15 | 125 |
| `.figma/make/deploy.json` | 3 | 4 | 37 |
| `.figma/make/dev` | 4 | 8 | 52 |
| `.figma/make/dev.json` | 9 | 11 | 114 |
| `.figma/make/format` | 4 | 10 | 63 |
| `.figma/make/install` | 4 | 8 | 73 |
| `.figma/make/langserver` | 3 | 11 | 106 |
| `.figma/make/site.json` | 1 | 1 | 3 |
| `.figma/make/template-transition.json` | 6 | 10 | 205 |
| `.gitattributes` | 145 | 595 | 7,671 |
| `.gitignore` | 30 | 75 | 588 |
| `.mise.toml` | 3 | 7 | 48 |
| `AGENTS.md` | 496 | 3,550 | 25,254 |
| `LICENSE` | 21 | 170 | 1,070 |
| `docs/ACCESSIBILITY.md` | 31 | 342 | 1,917 |
| `docs/ADMIN_GUIDE.md` | 80 | 680 | 3,885 |
| `docs/API.md` | 94 | 719 | 4,040 |
| `docs/ARCHITECTURE.md` | 126 | 937 | 5,971 |
| `docs/CODE_OF_CONDUCT.md` | 47 | 354 | 2,199 |
| `docs/CONTRIBUTING.md` | 43 | 336 | 2,199 |
| `docs/DATABASE.md` | 84 | 561 | 3,324 |
| `docs/DEPLOYMENT.md` | 81 | 553 | 3,616 |
| `docs/DESIGN.md` | 140 | 1,334 | 7,940 |
| `docs/LOGIC.md` | 214 | 2,058 | 11,930 |
| `docs/SECURITY.md` | 55 | 528 | 3,074 |
| `docs/STUDENT_GUIDE.md` | 42 | 340 | 2,096 |
| `docs/TESTING.md` | 34 | 302 | 1,818 |
| `figma-image-loader.js` | 9 | 28 | 225 |
| `jsconfig.json` | 11 | 23 | 259 |
| `next.config.mjs` | 49 | 105 | 1,048 |
| `package-lock.json` | 3,245 | 5,724 | 110,448 |
| `package.json` | 42 | 88 | 1,055 |
| `postcss.config.mjs` | 8 | 17 | 144 |
| `public/favicon.ico` | 3 | 6 | 131 |
| `scripts/count-code.mjs` | 77 | 438 | 3,619 |
| `scripts/migrate-to-atlas.mjs` | 150 | 775 | 6,888 |
| `scripts/reset-admin.mjs` | 16 | 86 | 703 |
| `src/app/(frontend)/.figma/make/[asset]/route.js` | 34 | 98 | 883 |
| `src/app/(frontend)/PortalMount.jsx` | 7 | 15 | 121 |
| `src/app/(frontend)/[...slug]/page.jsx` | 9 | 51 | 343 |
| `src/app/(frontend)/layout.jsx` | 103 | 251 | 3,196 |
| `src/app/(frontend)/not-found.jsx` | 18 | 59 | 591 |
| `src/app/(frontend)/page.jsx` | 5 | 13 | 105 |
| `src/app/(frontend)/portal-api/[resource]/route.js` | 317 | 2,102 | 16,242 |
| `src/app/(frontend)/portal-api/auth/route.js` | 124 | 712 | 5,778 |
| `src/app/(frontend)/styles.css` | 6,232 | 11,784 | 112,104 |
| `src/app/(frontend)/styles/academic-overview.css` | 253 | 644 | 6,184 |
| `src/app/(frontend)/styles/admin-dashboard.css` | 211 | 551 | 5,660 |
| `src/app/(frontend)/styles/admin-faculty-buckets.css` | 55 | 103 | 1,295 |
| `src/app/(frontend)/styles/admin-profile.css` | 356 | 636 | 6,599 |
| `src/app/(frontend)/styles/admin-reset-password.css` | 552 | 1,007 | 10,472 |
| `src/app/(frontend)/styles/admin-shell.css` | 688 | 1,355 | 13,856 |
| `src/app/(frontend)/styles/admin-students.css` | 470 | 896 | 9,061 |
| `src/app/(frontend)/styles/cluster-selection.css` | 398 | 912 | 8,552 |
| `src/app/(frontend)/styles/developer-page.css` | 400 | 1,044 | 9,257 |
| `src/app/(frontend)/styles/faculty-directory.css` | 134 | 389 | 3,968 |
| `src/app/(frontend)/styles/faculty-preferences.css` | 631 | 1,213 | 12,381 |
| `src/app/(frontend)/styles/motion-interactions.css` | 310 | 617 | 8,524 |
| `src/app/(frontend)/styles/my-preferences.css` | 495 | 1,156 | 11,315 |
| `src/app/(frontend)/styles/platform-responsive.css` | 462 | 1,028 | 10,791 |
| `src/app/(frontend)/styles/portal-shell.css` | 962 | 2,182 | 21,485 |
| `src/app/(frontend)/styles/student-profile.css` | 160 | 298 | 3,191 |
| `src/app/(frontend)/styles/subject-selection.css` | 692 | 1,399 | 14,510 |
| `src/lib/catalogue.js` | 13 | 79 | 635 |
| `src/lib/db.js` | 59 | 234 | 1,934 |
| `src/lib/make-custom-code.jsx` | 79 | 208 | 2,014 |
| `src/lib/make-site-settings.js` | 7 | 19 | 210 |
| `src/lib/passwords.js` | 92 | 587 | 4,727 |
| `src/lib/portal-auth.js` | 65 | 318 | 2,598 |
| `src/lib/rate-limit.js` | 65 | 404 | 2,727 |
| `src/lib/records.js` | 214 | 924 | 8,075 |
| `src/portal/app/App.jsx` | 30 | 69 | 667 |
| `src/portal/app/routes.jsx` | 145 | 448 | 5,217 |
| `src/portal/components/academic/PreferenceSelect.jsx` | 85 | 257 | 2,800 |
| `src/portal/components/common/Brand.jsx` | 11 | 35 | 350 |
| `src/portal/components/common/OverlayPortal.jsx` | 23 | 91 | 709 |
| `src/portal/components/common/PageHeading.jsx` | 12 | 33 | 412 |
| `src/portal/components/common/PasswordInput.jsx` | 24 | 59 | 618 |
| `src/portal/components/common/PasswordRules.jsx` | 17 | 66 | 567 |
| `src/portal/components/common/PasswordSupportModal.jsx` | 98 | 322 | 4,262 |
| `src/portal/components/common/RegistrationGuidelinesModal.jsx` | 159 | 573 | 7,637 |
| `src/portal/components/common/Select.jsx` | 183 | 871 | 7,793 |
| `src/portal/components/layout/PortalFooter.jsx` | 110 | 300 | 3,818 |
| `src/portal/components/layout/PortalShell.jsx` | 112 | 350 | 3,983 |
| `src/portal/context/AuthContext.jsx` | 84 | 313 | 3,065 |
| `src/portal/hooks/useAuth.js` | 8 | 33 | 259 |
| `src/portal/hooks/useAutoClear.js` | 11 | 53 | 399 |
| `src/portal/hooks/useFaculty.js` | 6 | 26 | 247 |
| `src/portal/pages/AcademicOverview.jsx` | 190 | 471 | 6,810 |
| `src/portal/pages/Admin.jsx` | 416 | 1,142 | 13,189 |
| `src/portal/pages/ClusterSelection.jsx` | 150 | 402 | 5,307 |
| `src/portal/pages/Developer.jsx` | 155 | 1,252 | 10,929 |
| `src/portal/pages/FacultyDirectory.jsx` | 427 | 1,174 | 16,136 |
| `src/portal/pages/FacultyPreferences.jsx` | 734 | 1,892 | 31,235 |
| `src/portal/pages/Login.jsx` | 136 | 393 | 4,980 |
| `src/portal/pages/MyPreferences.jsx` | 224 | 655 | 8,571 |
| `src/portal/pages/MyProfile.jsx` | 273 | 809 | 11,110 |
| `src/portal/pages/SubjectSelection.jsx` | 429 | 1,071 | 16,355 |
| `src/portal/pages/admin/AdminPresence.jsx` | 34 | 130 | 1,390 |
| `src/portal/pages/admin/AdminProfilePage.jsx` | 155 | 392 | 5,573 |
| `src/portal/pages/admin/AdminsPage.jsx` | 68 | 207 | 3,074 |
| `src/portal/pages/admin/BucketsPage.jsx` | 422 | 997 | 15,509 |
| `src/portal/pages/admin/BulkDataPanel.jsx` | 175 | 749 | 8,249 |
| `src/portal/pages/admin/CoursesPage.jsx` | 463 | 1,080 | 16,513 |
| `src/portal/pages/admin/DashboardPage.jsx` | 204 | 473 | 7,238 |
| `src/portal/pages/admin/FacultyPage.jsx` | 403 | 980 | 14,807 |
| `src/portal/pages/admin/RecordModal.jsx` | 152 | 446 | 5,611 |
| `src/portal/pages/admin/ResetPasswordPage.jsx` | 299 | 743 | 10,828 |
| `src/portal/pages/admin/StudentLoginDialog.jsx` | 142 | 514 | 6,095 |
| `src/portal/pages/admin/StudentsPage.jsx` | 476 | 1,100 | 17,502 |
| `src/portal/pages/admin/adminConfig.js` | 111 | 452 | 3,939 |
| `src/portal/pages/admin/bulkExport.js` | 109 | 601 | 5,512 |
| `src/portal/pages/admin/bulkImport.js` | 107 | 705 | 5,386 |
| `src/portal/services/academicData.js` | 30 | 176 | 1,286 |
| `src/portal/services/facultyDirectoryPdfService.js` | 306 | 1,061 | 9,281 |
| `src/portal/services/facultyService.js` | 6 | 33 | 277 |
| `src/portal/services/registrationService.js` | 118 | 561 | 4,058 |
| `src/portal/services/request.js` | 15 | 95 | 648 |
| `src/portal/services/studentData.js` | 10 | 38 | 270 |
| `src/portal/utils/routes.js` | 30 | 74 | 899 |
| `src/portal/utils/validation.js` | 22 | 128 | 928 |
| `tests/e2e.test.mjs` | 511 | 3,443 | 30,265 |
| `tsconfig.json` | 35 | 58 | 691 |
| `vercel.json` | 3 | 4 | 26 |
| `public/assets/cse2-logo.png` | image | – | 27,948 bytes |
| `public/assets/klef-logo.png` | image | – | 147,336 bytes |
| `public/assets/share-preview.png` | image | – | 100,708 bytes |
| `public/favicon.png` | image | – | 53,455 bytes |

</details>

<!-- counts:end -->

## People

Designed and developed by **G. Bhaanu Sai** ([@BhaanuG](https://github.com/BhaanuG)), with contributions by [@Akhilpanvi](https://github.com/Akhilpanvi).

Released under the [MIT License](LICENSE). The KL University and CSE-2 names and logos belong to the university and are not covered by it.
