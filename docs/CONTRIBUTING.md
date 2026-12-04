# Contributing

[← README](../README.md) · See also: [Architecture](ARCHITECTURE.md) · [Testing](TESTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md)

Thank you for helping. Small, focused changes are easiest to review.

## Steps

1. Create a branch from `main`, or fork the repository.
2. Set the project up as in the [README](../README.md#run-it-on-your-computer).
3. Make the change, and add or adjust a test if behaviour changes.
4. Run `npm run build` and [`npm test`](TESTING.md).
5. Open a pull request that says what changed, why, and how you checked it. Add a screenshot if it can be seen.

**Merging into `main` puts the change live straight away.**

## Never commit

- `.env` files, connection strings or secrets
- Real student, parent or faculty data: exports, backups, screenshots, test data
- First-password lists (`one-time-passwords-*.csv`)

Something slipped in? Deleting it in a new commit is not enough, because the history keeps it. Tell the maintainer privately at once, and change any secret it contained.

## Conventions

- **Check on the server.** Every new endpoint starts with `requireAccount()`, with the role it needs.
- **Validate in `src/lib/records.js`.** It lists the fields that can be written. Never pass a request body to the database.
- **Expect errors to be read.** Throw `HttpError(status, 'A sentence the user understands.')`.
- **Call the API through `request()`** in `src/portal/services/request.js`.
- **Use the shared parts:** `Select` instead of `<select>`, `OverlayPortal` for dialogs, `PasswordInput` for passwords, `useAutoClear` for messages.
- **Admin form fields** belong in `adminConfig.js`. The form, the export and the import follow.
- **Styles:** Tailwind classes for new parts; screen-size rules in `platform-responsive.css`.
- **Dependencies:** use what Node, the browser or the project already offers before adding one.
- Comments explain *why*. The code shows *what*.

## Pull request checklist

- [ ] `npm run build` and `npm test` pass
- [ ] Works on a phone and with the keyboard
- [ ] No personal data or secrets
- [ ] Documentation in `docs/` still true
- [ ] `npm run count` run if files were added or removed
