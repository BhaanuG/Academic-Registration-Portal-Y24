# Testing

[← README](../README.md) · See also: [Contributing](CONTRIBUTING.md) · [API](API.md)

## API tests

```bash
npm run build
MONGODB_URI=mongodb://127.0.0.1:27017 npm test
```

`tests/e2e.test.mjs` starts the production build on port 3199 against a **temporary database with invented data**, and deletes that database afterwards. It needs no test library, only Node.

Use a local MongoDB. On any server the tests create and drop their own `portal_e2e_…` database and touch nothing else.

| Area | Checked |
| --- | --- |
| Access | Visitors get nothing; students cannot reach admin data; password fields are never sent |
| Sign-in | Wrong passwords, database operators in place of text, forged cookies, sessions ending when a password changes |
| Passwords | Strength rules, first passwords, resets, following the mobile number, the encrypted copy and who can read it |
| Choices | Many students at once, invalid choices dropped, old tabs refused, hidden and removed courses and lecturers |
| Admin | Adding, editing and deleting; admin accounts; not being able to lock yourself out |
| Import and export | Exports match the choices; importing an export changes nothing; errors per row; replacing a list; history |
| Limits | Guessing passwords, flooding the API |

## Before a release, by hand

The pages have no automated tests in this repository. With invented accounts:

1. Student: sign in, choose a course in every bucket, fill every dropdown, reload, and check *My Preference*.
2. Student: change the password, sign out, sign in with the new one.
3. Admin: add, edit and delete a record; export; import the same file (nothing should change).
4. Repeat the student steps on a phone.
5. Look at each page at 360, 768, 1024, 1366 and 1920 px. Nothing may be cut off, and the page must not scroll sideways.
