# Security policy

[← README](../README.md) · See also: [API](API.md) · [Database](DATABASE.md) · [Deployment](DEPLOYMENT.md)

## Reporting a problem

Please **do not open a public issue**. Email **Bhaanugali@gmail.com** with what you found, how to repeat it and what it allows.

Use only your own account, do not look at other people's data, and do not try to overload the portal. We will answer as soon as we can and tell you when it is fixed.

Only the current `main` branch, the version that is live, is supported.

## How it is protected

### Accounts

| | |
| --- | --- |
| Sign-in | Passwords are checked against salted **scrypt** hashes. An unknown ID takes as long as a wrong password. |
| Sessions | An `httpOnly`, `SameSite=Lax`, `Secure` cookie signed with HMAC-SHA-256, valid for 8 hours. It is tied to the password: changing or resetting it ends every other session. |
| New passwords | At least 8 characters with a capital letter, small letter, number and symbol |
| Guessing | Limited per account and per network ([numbers](API.md#limits)) |
| Roles | Student or administrator, checked on the server for every request |

### Passwords administrators can read

The department asked for administrators to be able to tell students their password. This is a deliberate trade-off, so it is described here in full.

- When a **student** chooses a password, the server stores the hash used for signing in **and** a copy encrypted with **AES-256-GCM**. Admin passwords have no such copy.
- The key is derived from `SESSION_SECRET`, which exists only in the server's environment. A copy of the database alone does not reveal the passwords. Someone with **both** the database and that secret could read them.
- The copy is tied to one student and one hash, so it cannot be moved to another account.
- Only a signed-in administrator can request it, for one student at a time, and each request is recorded in `password_views`.
- It is never part of any list, export or student answer.
- Students are told on the page where they change their password, and asked not to reuse one from elsewhere.

To end this practice: in `src/app/(frontend)/portal-api/auth/route.js` use `hashPassword` for students too, and remove `passwordCipher` from every student.

### Data

- Only listed fields can be written, and types are checked, so database operators cannot be passed in.
- CSV exports neutralise text that Excel would run as a formula.
- Error details stay in the server log. Users get a plain message.
- Answers from the API are never cached.

## For administrators

- Change the first password at once and do not share accounts.
- Remove admins who no longer need access.
- Treat exports as confidential and delete them after use.
- First passwords are easy to guess for someone who knows the student. Ask students to change theirs on the first day.

## For maintainers

- Secrets live only in Vercel and in a local `.env`.
- If a secret or personal data was ever committed, change the secret and have the data removed from the Git history. A new commit does not remove it.
