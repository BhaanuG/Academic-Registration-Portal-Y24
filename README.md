<div align="center">

<a href="https://github.com/BhaanuG/Academic-Registration-Portal-Y24">
  <img src="public/assets/klef-logo.png" alt="KLEF University Logo" width="340" style="object-fit: contain;" />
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

At KL University, hundreds of Y24 CSE-2 engineering students register each semester for their upcoming courses, pick their subjects across academic buckets, and rank their preferred faculty members.

I designed and built this portal to replace manual, error-prone registration with a clean, dependable web app that works smoothly on phones, tablets, and laptops — guiding each student step-by-step through cluster allocation, bucket-based course selection, faculty preference ranking, and profile/password management.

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

1. **Simple Sign-In (`/KLEF/3-2/GBS.php`)**: Students sign in with their 10-digit University Registration Number and registered Date of Birth (or custom password).
2. **Academic Overview (`Academic-Overview.php`)**: Displays enrollment identity, counselor details, and registration progress.
3. **Cluster Confirmation (`Cluster-Selection.php`)**: Automatically locks students into their assigned cohort (`Cluster 1` or `Cluster 2`).
4. **Course Selection (`Subject-Selection.php`)**: Students pick subjects across the 7 academic buckets with live credit tracking.
5. **Faculty Preferences & Directory**: Students rank 1st, 2nd, and 3rd choice professors per component (`L`, `T`, `P`, `S`) and browse the searchable faculty directory.
6. **Administrator Workspace (`/KLEF/3-2/Admin/G-Bhaanu-Sai/Dashboard.php`)**: Full admin console for Dashboard, Students Management, Faculty Allocations, Course Buckets, Course Catalog, Reset Password (with Admin-only **Login to Student ID** lookup), and Administrator My Profile.

---

## Complete page address map

| View | Web Address | Who uses it | Purpose |
| :--- | :--- | :--- | :--- |
| **Sign-In** | `/KLEF/3-2/GBS.php` | Students & Staff | Login with 10-digit ID and DOB / password |
| **Overview** | `/KLEF/3-2/{id}/{name}/Academic-Overview.php` | Students | Progress, credit summary, and counselor info |
| **Cluster** | `/KLEF/3-2/{id}/{name}/Cluster-Selection.php` | Students | View specialization cohort (Cluster 1 or 2) |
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

```bash
git clone https://github.com/BhaanuG/Academic-Registration-Portal-Y24.git
cd "Academic-Registration-Portal-Y24"
npm install
npm run dev
```

Build for production:
```bash
npm run build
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

<table align="center">
  <tr>
    <td align="center">
      <a href="https://github.com/BhaanuG">
        <img src="https://github.com/BhaanuG.png" width="100px;" alt="Bhaanu Gali" style="border-radius: 50%;" /><br />
        <b>BhaanuG (Bhaanu Gali)</b>
      </a><br />
      Lead Developer &amp; Systems Architect<br />
      <code>2400030952</code> &bull; <a href="mailto:Bhaanugali@gmail.com">Bhaanugali@gmail.com</a>
    </td>
    <td align="center">
      <a href="https://github.com/Akhilpanvi">
        <img src="https://github.com/Akhilpanvi.png" width="100px;" alt="Akhilpanvi" style="border-radius: 50%;" /><br />
        <b>Akhilpanvi</b>
      </a><br />
      Contributor
    </td>
  </tr>
</table>

---

## Project Documentation & Guidelines

- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**: System architecture, database schema, and auth flow.
- **[LICENSE](LICENSE)**: Legal terms under the MIT Open Source License.
- **[CONTRIBUTING.md](CONTRIBUTING.md)**: Rules and workflow for contributing to this repository.
- **[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)**: Community standards and reporting guidelines.
- **[SECURITY.md](SECURITY.md)**: How to privately report security concerns.
- **[ACCESSIBILITY.md](ACCESSIBILITY.md)**: Our commitment to WCAG 2.1 AA accessibility standards.
