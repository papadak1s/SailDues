# Changelog

All notable changes to this project are listed here. Versions follow [Semantic Versioning](https://semver.org/).

## 1.0.0 - 2026-12-10

First public release.

### Features

- Single administrator login with salted PBKDF2 password hashes, a lockout after failed attempts,
  and password / username change in the app
- Members: add, edit, deactivate and reactivate, search by name, member number or phone
- Charges from editable price plans (1 month, 3 months, annual) or a custom amount
- Payments with numbered PDF receipts (print or share)
- Cancelling a transaction instead of deleting it, so receipt numbers stay intact
- Recent transactions beside the member list (under it on phones)
- Backup to a JSON file and checked restore; Excel export of members and transactions
- Light and dark mode, responsive layout, accessible forms and error messages
- Runs on Android, iOS and the web from one codebase, with all data stored on the device

### Security

- Demo builds keep a public password for testers; production builds make the administrator choose
  a new password at the first login
- Every value printed on a receipt is escaped, and backup files are strictly validated
- The web demo is served with a strict Content-Security-Policy and other security headers

