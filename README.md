<div align="center">

<a href="https://github.com/BhaanuG/Academic-Registration-Portal-Y24">
  <img src="public/assets/klef-logo.png" alt="KLEF University Logo" width="380" style="object-fit: contain;" />
</a>

# Academic Registration Portal (Y24 Batch)

### Course Registration and Faculty Preference Platform
**KLEF Deemed to be University (KL University)**  
*Department of Computer Science & Engineering (CSE-2)*

<p align="center">
  <b>Built by <a href="mailto:Bhaanugali@gmail.com">Bhaanu G (G. Bhaanu Sai)</a></b><br/>
  <code>Student ID / Reg No: 2400030952</code> &bull; 
  <a href="mailto:Bhaanugali@gmail.com">Bhaanugali@gmail.com</a> &bull; 
  <a href="mailto:2400030952@kluniversity.in">2400030952@kluniversity.in</a> &bull; 
  <a href="https://github.com/BhaanuG/Academic-Registration-Portal-Y24">GitHub Repository</a>
</p>

---

<p align="center">
  <img src="https://img.shields.io/badge/Active%20Students-716-blue?style=flat-square" alt="Students" />
  <img src="https://img.shields.io/badge/Faculty%20Members-12-indigo?style=flat-square" alt="Faculty" />
  <img src="https://img.shields.io/badge/Course%20Buckets-7-orange?style=flat-square" alt="Buckets" />
  <img src="https://img.shields.io/badge/Next.js-16.5.0-black?style=flat-square&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Tailwind-v4.0-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Auth-HS256%20JWT-10B981?style=flat-square" alt="HS256 JWT" />
</p>

</div>

---

## What is this project?

At KL University, **716** Y24 CSE-2 engineering students register each semester for their upcoming courses, pick their subjects across **7 academic buckets**, and rank their preferred faculty members.

If you have ever been through university course registration, you know how messy it usually is:
- Registration opens, and hundreds of students hit the website at once — pages freeze or time out.
- A student spends 20 minutes carefully picking subjects, only for a dropped connection to wipe out their selections.
- Students accidentally pick a section meant for a different cohort or end up with timetable clashes.
- Nobody knows for sure if their choices were saved, and students have to take phone photos of their screens as proof.

I designed and built this portal to completely replace that messy process with a clean, dependable web app that works smoothly on phones, tablets, and laptops. It guides each student step-by-step through cluster allocation, bucket-based course selection, faculty preference ranking (`L`, `T`, `P`, `S`), and downloadable PDF/PNG proof.

---

## Technologies Used (Explained Simply)

| Technology | Version | What it does in this project |
| :--- | :--- | :--- |
| **Next.js** | `16.5.0` | Powers the web application, server-side rendering, and `/portal-api/*` backend routes. |
| **React** | `19` | Builds the interactive user interface (modals, live credit counters, preference selectors, and tables). |
| **Tailwind CSS** | `v4.0` | Styles every page cleanly so it adapts to phones, tablets, and desktop screens. |
| **HS256 JWT** | `httpOnly` | Secures student and administrator sessions with signed, tamper-proof login cookies. |
| **PDF & PNG Export** | Client-side | Lets students download an official PDF Faculty Directory and a PNG Preference Receipt. |

---

## How does it work for a student?

Here is the exact journey a student goes through when using the portal:

```
[ Step 1: Login ] ──▶ [ Step 2: Overview ] ──▶ [ Step 3: Cluster Cohort ]
Enter ID & DOB/PW        See progress & counselor    Assigned to Cluster 1 / 2
                                                               │
                                                               ▼
[ Step 6: Get Receipts ] ◀── [ Step 5: Faculty Rank ] ◀── [ Step 4: Pick Courses ]
Download PDF & PNG proof     Rank 1st, 2nd, 3rd choices     Pick subjects across 7 buckets
```

### 1. Simple Sign-In (`/KLEF/3-2/GBS.php`)
Students sign in using their 10-digit University Registration Number (like `2400030952`) and their registered Date of Birth (or custom password).

### 2. Academic Overview (`Academic-Overview.php`)
Right after signing in, students see their personalized dashboard:
- Their enrollment identity and registration progress checklist.
- Their assigned academic counselor's name and contact details.
- Live credit summary and important university registration guidelines.

### 3. Cluster Confirmation (`Cluster-Selection.php`)
To keep sections balanced and prevent timetable clashes, the department assigns students to one of two cohorts:
- **Cluster 1** and **Cluster 2** — the portal automatically locks each student into their assigned cluster so they cannot accidentally register for the wrong group.

### 4. Course Selection (`Subject-Selection.php`)
The curriculum is organized into **7 academic buckets**. As the student selects subjects from each bucket, a live counter updates their total credits in real time so they never submit under or over the required limit.

### 5. Ranking Preferred Teachers (`Faculty-Preferences.php` & `Faculty-Directory.php`)
For every selected course, students rank their **1st, 2nd, and 3rd choice professors** per teaching component:
- **L** (Lecture), **T** (Tutorial), **P** (Practical / Lab), and **S** (Skill).
- Students can also browse the searchable **Faculty Directory** and export it as a **PDF**.

### 6. Saving and Getting Proof (`My-Preference.php` & `My-Profile.php`)
When finished, the student sees a clean summary grid of all chosen subjects and faculty rankings:
- **Download PNG Receipt:** Generates an official image receipt with their name, registration number, and selections.
- **My Profile:** Lets students view their personal details and update their password.

---

## Administrator Workspace (`/KLEF/3-2/Admin/G-Bhaanu-Sai/Dashboard.php`)

Staff and department administrators have a dedicated console to manage the entire semester registration:
- **Dashboard:** Live registration statistics and quick actions.
- **Students Management:** Search, filter, inspect, and update all **716** student records.
- **Faculty Allocations:** Search faculty, view assigned courses and components (`L`, `T`, `P`, `S`), and manage allocations.
- **Course Buckets & Catalog:** Configure the 7 academic bucket rules and manage curriculum courses.
- **Reset Password:** Reset student passwords or use the Admin-only **Login to Student ID** lookup to troubleshoot a student's view.

---

## Complete page address map

| View | Web Address | Who uses it | Purpose |
| :--- | :--- | :--- | :--- |
| **Sign-In** | `/KLEF/3-2/GBS.php` | Students & Staff | Login with 10-digit ID and DOB / password |
| **Overview** | `/KLEF/3-2/{id}/{name}/Academic-Overview.php` | Students | Progress, credit summary, and counselor info |
| **Cluster** | `/KLEF/3-2/{id}/{name}/Cluster-Selection.php` | Students | View specialization cohort (`Cluster 1` or `2`) |
| **Courses** | `/KLEF/3-2/{id}/{name}/Subject-Selection.php` | Students | Pick subjects across 7 buckets |
| **Faculty** | `/KLEF/3-2/{id}/{name}/Faculty-Preferences.php` | Students | Rank 1st, 2nd, and 3rd choice professors |
| **Directory** | `/KLEF/3-2/{id}/{name}/Faculty-Directory.php` | Students | Searchable faculty directory with PDF export |
| **Summary** | `/KLEF/3-2/{id}/{name}/My-Preference.php` | Students | Final review grid with PNG receipt download |
| **Profile** | `/KLEF/3-2/{id}/{name}/My-Profile.php` | Students | Personal info and password management |
| **Admin** | `/KLEF/3-2/Admin/G-Bhaanu-Sai/Dashboard.php` | Staff / Admin | Overall registration stats and quick actions |
| **Students** | `/KLEF/3-2/Admin/G-Bhaanu-Sai/Students.php` | Staff / Admin | Search and manage all 716 student records |
| **Faculty** | `/KLEF/3-2/Admin/G-Bhaanu-Sai/Faculty.php` | Staff / Admin | Search and inspect faculty assignments |
| **Buckets** | `/KLEF/3-2/Admin/G-Bhaanu-Sai/Buckets.php` | Staff / Admin | Configure academic bucket rules |
| **Catalog** | `/KLEF/3-2/Admin/G-Bhaanu-Sai/Courses.php` | Staff / Admin | View curriculum courses |
| **About Me** | `/KLEF/3-2/Developer/G-Bhaanu-Sai.php` | Everyone | Developer portfolio and bio |

---

## How to run this project locally

**Prerequisites:** Install [Node.js](https://nodejs.org/) (v20 or newer) and [Git](https://git-scm.com/).

```bash
# 1. Clone the repository
git clone https://github.com/BhaanuG/Academic-Registration-Portal-Y24.git
cd "Academic-Registration-Portal-Y24"

# 2. Install dependencies
npm install

# 3. Start the development server (http://localhost:3000)
npm run dev
```

Build for production:
```bash
npm run build
npm start
```

---

## Codebase Granular Character, Word, File & Line Counts

Measured across all **111** tracked repository files (**106** text files + **5** binary assets):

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

---

## Contributors & Author

- **Lead Author & Maintainer:** [**BhaanuG** (G. Bhaanu Sai)](https://github.com/BhaanuG) — Architecture, Student Portal, Admin Console, Auth & Deployment
- **Contributor:** [**Akhilpanvi**](https://github.com/Akhilpanvi) — UI & Feature Contributions

---

## Project Documentation & Guidelines

- [Architecture Documentation](docs/ARCHITECTURE.md)
- [MIT License](LICENSE)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)
- [Accessibility Statement](ACCESSIBILITY.md)
