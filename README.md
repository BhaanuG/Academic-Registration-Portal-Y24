<div align="center">

<a href="https://github.com/BhaanuG/Academic-Registration-Portal-Y24">
  <img src="public/assets/klef-logo.png" alt="KLEF University Logo" width="340" style="object-fit: contain;" />
</a>

# Academic Registration Portal (Y24 Batch)

### Course Registration and Faculty Preference Platform
**KLEF Deemed to be University (KL University)**  
*Department of Computer Science & Engineering (CSE-2)*

<p align="center">
  <b>Built by <a href="mailto:Bhaanugali@gmail.com">G. Bhaanu Sai (Bhaanu G)</a></b><br/>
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

At KL University, hundreds of Y24 CSE-2 students register each semester for their upcoming courses, pick subjects across academic buckets, and rank their preferred faculty members.

This portal replaces manual and error-prone registration with a fast, mobile-friendly web application that guides each student step-by-step through cluster allocation, bucket-based course selection, faculty preference ranking, and profile/password management — backed by a cloud database and HS256 JWT session authentication.

---

## How does it work for a student?

```
[ Step 1: Login ] ──▶ [ Step 2: Overview ] ──▶ [ Step 3: Cluster Cohort ]
Enter ID & DOB/PW        See progress & counselor    Assigned to Cluster 1 / 2
                                                               │
                                                               ▼
[ Step 6: My Profile ] ◀── [ Step 5: Faculty Rank ] ◀── [ Step 4: Pick Courses ]
Manage password & info     Rank preferred faculty        Pick subjects across 7 buckets
```

1. **Sign-In (`/KLEF/3-2/GBS.php`)**: Students sign in with their 10-digit University Registration Number and registered Date of Birth (or custom password).
2. **Academic Overview**: Displays enrollment identity, counselor details, and registration progress.
3. **Cluster Confirmation**: Locks students into their assigned cohort cluster (`Cluster 1` or `Cluster 2`).
4. **Course Selection**: Students select subjects across the 7 academic buckets.
5. **Faculty Preferences & Directory**: Students rank preferred faculty per subject component (`L`, `T`, `P`, `S`) and browse the faculty directory.
6. **Administrator Workspace**: Dedicated admin console for Dashboard, Students Management, Faculty Allocations, Course Buckets, Course Catalog, Reset Password (with Admin-only **Login to Student ID** lookup), and Administrator My Profile.

---

## Documentation

- [Architecture & Database Guide](docs/ARCHITECTURE.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Security Policy](SECURITY.md)
- [Accessibility Statement](ACCESSIBILITY.md)
- [License (MIT)](LICENSE)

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
