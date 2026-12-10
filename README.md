# SailDues

Member dues and receipts app for a sailing club. It keeps the member list, every charge and
payment, each member's balance, and issues numbered PDF receipts. Runs on Android, iOS and in the
browser from one Expo / React Native codebase, with all data stored locally on the device (SQLite).

Εφαρμογή διαχείρισης συνδρομών και αποδείξεων για ιστιοπλοϊκό όμιλο.

## Demo login (for testers)

| Username           | Password             |
| ------------------ | -------------------- |
| `IstoploikosAdmin` | `IstoploikosKwdikos` |

These credentials are public on purpose so anyone can try the demo. While the default password is
in use the app shows a warning in Settings. **For real use, change it right away** from
Ρυθμίσεις > Αλλαγή κωδικού (the username can be changed too, from Ρυθμίσεις > Όνομα χρήστη).

The club details printed on receipts start as fictional demo values and are changed in the app
from Ρυθμίσεις > Στοιχεία ομίλου (no rebuild needed).

## Features

- Single administrator login. Passwords are stored as salted PBKDF2-HMAC-SHA256 hashes (older
  SHA-256 hashes are upgraded automatically at login); the lockout after failed attempts survives
  a page reload; password and username can be changed in the app
- Money is stored in cents (whole numbers), so balances are always exact
- Members: add, edit, deactivate / reactivate, search by name, member number or phone
  (accents and case ignored), Greek alphabetical order
- Filters: active members, debtors, inactive members, with the total amount owed
  (and what deactivated members still owe)
- Charges from fixed plans (1 month, 3 months, annual) with editable prices, or a custom amount
- Bulk charge of all active members (e.g. the annual fee) in one step, with a warning if the same
  charge was already made and a one-step cancel of the whole bulk charge
- Payments with automatically numbered PDF receipts (print or share)
- Cancelling a transaction instead of deleting it, so receipt numbering stays intact
- Call / SMS reminder / email buttons on each member
- Backup to a JSON file and restore from it; every record is checked before anything is replaced,
  and the app shows when the last backup was made
- Excel (.xlsx) export of members and transactions, one field per column, generated without libraries
- Input validation (names, email, phone, amounts, dates) with unit tests
- Destructive actions confirmed with the admin password
- Light and dark mode, shared design system (theme + reusable components), native icons
  (SF Symbols on iOS, Material Symbols on Android and web), toasts, empty states, loading states
- Responsive layout: a centered column on desktop browsers
- Error handling: friendly screens for crashes, missing records and a database that cannot open
  (e.g. the web app already open in another tab), and a message for every failed save

## Tech stack

- Expo SDK 58, React Native, TypeScript
- Expo Router (file-based navigation, protected routes)
- expo-sqlite with versioned migrations
- expo-crypto, expo-print, expo-sharing, expo-file-system, expo-document-picker
- Jest with jest-expo
- EAS Build for the Android APK

## Run locally

Requires Node.js LTS.

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go on your phone, or press `w` to open it in the browser.

Note for the web version: the database lives in the browser (OPFS), so only one tab can have the
app open at a time.

## Tests and checks

```bash
npm test            # unit and database tests
npm run typecheck   # type check
npx expo lint       # lint
```

The database tests run the app's real SQL and migrations against Node's built-in SQLite
(Node 22.13 or newer). GitHub Actions runs all three checks on every push (`.github/workflows/ci.yml`).

## Build an Android APK

Needs a free Expo account.

```bash
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

When the build finishes, EAS gives a link to download the `.apk` and install it on a phone.

## Publish the web demo

```bash
npx expo export -p web
```

This creates a static site in `dist/`. Upload that folder to a static host such as Netlify
(drag and drop at app.netlify.com/drop). The files in `public/` are copied into `dist/`:

- `_headers` sets the cross-origin headers the in-browser SQLite database needs
- `_redirects` sends every route to `index.html` so links like `/member/3` work on refresh

Other hosts need the same two headers:
`Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless`.

## Project structure

```
src/
  app/          screens (Expo Router routes)
  components/   shared UI (member form, plan picker, password confirmation, error screens)
    ui/         design system: Button, Card, TextField, ListRow, Banner, Toast, Icon...
  hooks/        data loading (useFocusQuery), save actions with errors (useAction), club details
  theme/        colors (light and dark), spacing, text styles
  config/       demo club details (the starting values)
  db/           migrations, table types, and every SQL query of the app (queries.ts)
    __tests__/  database tests
  lib/          auth, password hashing, validation, dates, formatting, backup, Excel, receipt HTML
    __tests__/  unit tests
scripts/
  make-icons.js draws the app icon, splash and favicon (node scripts/make-icons.js)
```

## Security notes

- All data stays on the device (SQLite on the phone, browser storage on the web). There is no server
  and nothing is sent anywhere.
- The login protects the app's screens, not the stored data, which is not encrypted. Use the app on
  your own device or browser profile with a screen lock, not on a shared computer.
- Builds made with the `production` EAS profile (`EXPO_PUBLIC_DEMO=false`) make the administrator
  choose a new password at the first login, so the public demo password cannot stay in use. The
  demo (`npx expo start`, web demo, `preview` APK) keeps the public password for testers.
- Backup files contain members' personal data and the password hash: keep them private.
- The web demo is served with a strict Content-Security-Policy and other security headers
  (`public/_headers`).

## Notes

Built as a learning project with the help of an AI coding assistant (Claude Code). Every feature
was reviewed and tested by hand.
