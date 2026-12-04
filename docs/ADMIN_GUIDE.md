# Administrator guide

[← README](../README.md) · See also: [Student guide](STUDENT_GUIDE.md) · [Security](SECURITY.md) · [Database](DATABASE.md)

Administrators sign in on the same page as students, with a 10-digit admin ID.

## Accounts and passwords

### Students

- A new student gets a first password, shown when you add them and explained in the form.
- Changing a student's contact details can change that first password too. The portal tells you when it does. **A password the student chose is never changed this way.**
- **Reset Password** puts a student back on their first password and signs them out everywhere.

### Look up a student's sign-in details

On **Reset Password**, scroll to the bottom and press **Login with Student ID**. Type the roll number to see the name, roll number, specialization, gender, mobile number and current password, with a button to copy it. This includes a password the student chose.

- Only administrators can open this, and each lookup is recorded with your name and the time.
- Check who you are talking to first, and give the password only to that student.
- *"Not available"* means the password was chosen before this feature existed, or the server's secret has changed since. Use the reset button in the same window.

### Administrators

**Admin Accounts** lists everyone with admin access. A new admin gets a random password that is **shown once**: copy it before leaving the page. You cannot delete or reset the account you are signed in with.

Every admin can see and change everything, including other admins. Add only people who need it.

If no admin can sign in, see [Deployment](DEPLOYMENT.md#a-locked-out-administrator).

## Records

| List | Good to know |
| --- | --- |
| Students | The roll number cannot be changed. Deleting a student deletes their choices. |
| Faculty | One section number per person. Course codes are separated by commas and must exist. |
| Course Buckets | A bucket with courses in it cannot be deleted. |
| Course Catalog | Turn off *Active in Course Catalog* to hide a course. Students who already chose it keep it; nobody new can. |

## Bulk export

**Dashboard → Bulk Export & Import.** The files are CSV and open in Excel.

| File | One row per |
| --- | --- |
| Registration Summary | Student: courses, credits, what is pending |
| Faculty Preferences | Student, course and component: three ranked choices |
| Students, Faculty, Courses, Buckets | Record |

Exports contain personal data. Do not post them in groups, email them widely or put them in this repository.

## Bulk import

1. **Export** the list first, to get the right columns.
2. Edit it in Excel and save as **CSV UTF-8 (Comma delimited)**.
3. Press **Import** and choose the file.
4. Read what will be added and overwritten, then confirm.

| Rule | |
| --- | --- |
| Same ID | The record is overwritten. There are never two. |
| Blank cell or missing column | Keeps the current value |
| Same ID twice in the file | An error |
| Any error | Nothing is saved. Every wrong row is listed with the reason. |
| Dates | `YYYY-MM-DD` or `DD/MM/YYYY` |
| Lists in one cell | `L, T, P` |

**Replace the whole list** also deletes everything that is *not* in the file. You see how many, and must type `REPLACE`. Replacing Students deletes the choices of those removed. **It cannot be undone**, so export first.

**Import History** shows who imported which file, when, and the result.

### Updating the faculty list

1. Export Faculty, replace the rows, tick **Replace the whole list** and import.
2. Students who had chosen someone who is gone see that choice as *pending*.
3. Tell students to open the portal and choose again. The portal does not send messages.

## Messages

Success and error messages disappear after 7 seconds. These stay: an admin's new password, the list of wrong import rows, and the warning that changes are not saved.
