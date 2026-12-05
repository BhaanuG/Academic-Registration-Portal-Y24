<div align="center">

<a href="https://github.com/BhaanuG/Academic-Registration-Portal-Y24">
  <img src="public/assets/klef-logo.png" alt="KLEF University Logo" width="320" style="object-fit: contain;" />
</a>

# Academic Registration Portal (Y24 Batch)

**Enterprise-Grade Course Registration & Faculty Preference Platform**  
*KLEF Deemed to be University (KL University) — Department of Computer Science & Engineering (CSE-2)*

<p align="center">
  <b>Lead Author & Maintainer:</b> <a href="mailto:Bhaanugali@gmail.com">Bhaanu G (G. Bhaanu Sai)</a> &bull;
  <code>Reg No: 2400030952</code><br/>
  <a href="mailto:Bhaanugali@gmail.com">Bhaanugali@gmail.com</a> &bull;
  <a href="mailto:2400030952@kluniversity.in">2400030952@kluniversity.in</a> &bull;
  <a href="https://github.com/BhaanuG/Academic-Registration-Portal-Y24">GitHub Repository</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Active%20Students-716-2563EB?style=for-the-badge" alt="Students" />
  <img src="https://img.shields.io/badge/Faculty%20Members-12-4F46E5?style=for-the-badge" alt="Faculty" />
  <img src="https://img.shields.io/badge/Course%20Buckets-7-EA580C?style=for-the-badge" alt="Buckets" />
  <img src="https://img.shields.io/badge/Next.js-16.5.0-000000?style=for-the-badge&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-0EA5E9?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-v4.0-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Auth-HS256%20JWT-059669?style=for-the-badge" alt="HS256 JWT" />
</p>

</div>

---

## Table of Contents

- [Executive Summary](#executive-summary)
- [Key Concepts](#key-concepts)
- [Technology Stack](#technology-stack)
- [Student & Administrator Workflows](#student--administrator-workflows)
- [Complete Route Map](#complete-route-map)
- [Local Setup & Deployment](#local-setup--deployment)
- [Codebase Metrics](#codebase-metrics)
- [Contributors & Author](#contributors--author)
- [Governance & Documentation](#governance--documentation)

---

## Executive Summary

At **KL University**, **716** Y24 CSE-2 engineering students register each semester for their upcoming courses, select subjects across **7 academic buckets**, and rank their preferred faculty members for each teaching component.

Traditional spreadsheet-based or fragmented registration workflows suffer from session timeouts, missed prerequisites, and lack of auditability. **Academic Registration Portal (Y24)** replaces that process with a responsive, role-based web platform engineered for reliability across mobile, tablet, and desktop devices:

- **Guided Student Workflow:** Step-by-step progression from sign-in and cluster verification to bucket-based course selection, faculty preference ranking, and downloadable PNG/PDF receipts.
- **Real-Time Validation:** Live credit tracking, automatic cohort locking (`Cluster 1` / `Cluster 2`), and conflict-free component selection (`L`, `T`, `P`, `S`).
- **Full Administrative Control:** Dedicated admin console for managing all 716 student records, faculty component allocations, bucket rules, course catalogs, and password resets.

---

## Key Concepts

| Concept | Description |
| :--- | :--- |
| **Cluster (`Cluster 1` / `Cluster 2`)** | Pre-assigned specialization cohort that determines which courses and sections a student can access. |
| **Academic Buckets (7 Buckets)** | Structured subject groups ensuring students satisfy curriculum credit requirements across categories. |
| **Course Components (`L`, `T`, `P`, `S`)** | **L**ecture, **T**utorial, **P**ractical (Lab), and **S**kill sessions. Different faculty may teach different components of the same course. |
| **Faculty Preferences (1st / 2nd / 3rd)** | Ranked professor choices submitted per component so the department can allocate seats fairly. |

---

## Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.5.0` (App Router) | Server-side rendering, routing, and API endpoints |
| **UI Library** | React `19` | Interactive client components and state management |
| **Styling** | Tailwind CSS `v4.0` | Responsive, utility-first design system |
| **Authentication** | `HS256` JWT (`httpOnly` cookies) | Stateless, role-based session security (Student / Admin) |
| **Exports** | Client-side PDF & PNG generation | Printable faculty directory and student preference receipts |

---

## Student & Administrator Workflows

### Student Journey

```
[ 1. Sign-In ] ──▶ [ 2. Overview ] ──▶ [ 3. Cluster Cohort ] ──▶ [ 4. Course Selection ]
 ID & DOB/PW        Progress &           Locked to Cluster 1/2     Pick across 7 buckets
                    Counselor info                                 with live credit tracking
                                                                             │
[ 6. Receipt & Profile ] ◀── [ 5. Faculty Preferences ] ◀────────────────────┘
 Download PNG receipt         Rank 1st, 2nd, 3rd choice
 & manage password            professors per L/T/P/S
```

### Role Capabilities

| Role | Key Capabilities |
| :--- | :--- |
| **Student** | Sign in with 10-digit ID, view academic overview & counselor, verify cluster, select courses across 7 buckets, rank 1st/2nd/3rd faculty per component, browse/export Faculty Directory (PDF), download Preference Receipt (PNG), and update password. |
| **Administrator** | Monitor live registration metrics, search/filter/edit all 716 students, inspect faculty course & component (`L`/`T`/`P`/`S`) allocations, configure bucket rules & course catalog, reset student passwords, and use **Login to Student ID** for troubleshooting. |

---

## Complete Route Map

| View | Route | Audience | Purpose |
| :--- | :--- | :--- | :--- |
| **Sign-In** | `/KLEF/3-2/GBS.php` | All Users | Authenticate with 10-digit ID and DOB / password |
| **Overview** | `/KLEF/3-2/{id}/{name}/Academic-Overview.php` | Student | Registration progress, credit summary, counselor info |
| **Cluster** | `/KLEF/3-2/{id}/{name}/Cluster-Selection.php` | Student | View assigned specialization cohort (`Cluster 1` / `2`) |
| **Courses** | `/KLEF/3-2/{id}/{name}/Subject-Selection.php` | Student | Select subjects across 7 academic buckets |
| **Faculty** | `/KLEF/3-2/{id}/{name}/Faculty-Preferences.php` | Student | Rank 1st, 2nd, and 3rd choice professors |
| **Directory** | `/KLEF/3-2/{id}/{name}/Faculty-Directory.php` | Student | Searchable faculty directory with PDF export |
| **Summary** | `/KLEF/3-2/{id}/{name}/My-Preference.php` | Student | Final preference grid with PNG receipt download |
| **Profile** | `/KLEF/3-2/{id}/{name}/My-Profile.php` | Student | Personal details and password management |
| **Admin Dashboard** | `/KLEF/3-2/Admin/G-Bhaanu-Sai/Dashboard.php` | Admin | Overall registration statistics and quick actions |
| **Students** | `/KLEF/3-2/Admin/G-Bhaanu-Sai/Students.php` | Admin | Search, inspect, and manage all 716 student records |
| **Faculty** | `/KLEF/3-2/Admin/G-Bhaanu-Sai/Faculty.php` | Admin | Inspect faculty assignments and component allocations |
| **Buckets** | `/KLEF/3-2/Admin/G-Bhaanu-Sai/Buckets.php` | Admin | Configure academic bucket rules |
| **Catalog** | `/KLEF/3-2/Admin/G-Bhaanu-Sai/Courses.php` | Admin | Manage curriculum courses |
| **About Me** | `/KLEF/3-2/Developer/G-Bhaanu-Sai.php` | Public | Developer portfolio and project bio |

---

## Local Setup & Deployment

**Prerequisites:** [Node.js](https://nodejs.org/) (v20+) and [Git](https://git-scm.com/).

```bash
# 1. Clone the repository
git clone https://github.com/BhaanuG/Academic-Registration-Portal-Y24.git
cd "Academic-Registration-Portal-Y24"

# 2. Install dependencies
npm install

# 3. Start the development server (http://localhost:3000)
npm run dev
```

**Production Build:**

```bash
npm run build
npm start
```

---

## Codebase Metrics

Measured across all **111** tracked repository files (**106** text files + **5** binary assets):

- **Total Tracked Files:** `111` (`106` text files)
- **Total Lines:** `26,890`
- **Total Words:** `69,480`
- **Total Characters:** `805,654`

| File Type | Files | Lines | Words | Characters |
| :--- | ---: | ---: | ---: | ---: |
| `.jsx` | 39 | 7,105 | 19,663 | 274,843 |
| `.css` | 18 | 13,184 | 26,506 | 269,115 |
| `.js` | 24 | 1,819 | 8,930 | 74,251 |
| `.mjs` | 5 | 697 | 4,124 | 36,835 |
| `.json` | 8 | 3,359 | 5,916 | 116,060 |
| `.md` | 1 | 497 | 3,550 | 25,254 |
| Other config/scripts | 11 | 229 | 791 | 9,296 |

---

## Contributors & Author

- **Lead Author & Maintainer:** [**BhaanuG** (G. Bhaanu Sai)](https://github.com/BhaanuG) — Architecture, Student Portal, Admin Console, Auth & Deployment
- **Contributor:** [**Akhilpanvi**](https://github.com/Akhilpanvi) — UI & Feature Contributions

---

## Governance & Documentation

- [Architecture Documentation](docs/ARCHITECTURE.md)
- [MIT License](LICENSE)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)
- [Accessibility Statement](ACCESSIBILITY.md)
