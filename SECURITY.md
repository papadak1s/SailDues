# Security policy

## Reporting a problem

If you find a security problem, please do not open a public issue. Use GitHub's
**Report a vulnerability** button on the repository's **Security** tab, so it can be fixed before
it is made public.

## How the app protects data, and its limits

- All data stays on the device: SQLite on the phone, browser storage (OPFS) on the web. There is no
  server, and nothing is sent anywhere.
- The administrator password is stored as a salted PBKDF2-HMAC-SHA256 hash. After repeated wrong
  attempts the login is locked for 30 seconds, even across a page reload.
- The login protects the app's screens, not the stored data, which is **not encrypted**. Use the
  app on your own device or browser profile with a screen lock, not on a shared computer.
- Demo builds use the public password from the README. Production builds (`EXPO_PUBLIC_DEMO=false`)
  make the administrator choose a new password at the first login.
- Backup files contain members' personal data and the password hash: keep them private.
