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
Ρυθμίσεις > Αλλαγή κωδικού.

The club details on receipts (`src/config/club.ts`) are fictional demo values.

## Features

- Single administrator login with salted SHA-256 password hash, lockout after failed attempts,
  and in-app password change
- Members: add, edit, deactivate / reactivate, search by name or member number
- Filters: active members, debtors, inactive members, with the total amount owed
- Charges from fixed plans (1 month, 3 months, annual) with editable prices, or a custom amount
- Bulk charge of all active members (e.g. the annual fee) in one step
- Payments with automatically numbered PDF receipts (print or share)
- Cancelling a transaction instead of deleting it, so receipt numbering stays intact
- Call / SMS reminder / email buttons on each member
- Backup to a JSON file and restore from it
- Excel (.xlsx) export of members and transactions, one field per column, generated without libraries
- Input validation (names, email, phone, amounts, dates) with unit tests
- Destructive actions confirmed with the admin password
- Light and dark mode, shared design system (theme + reusable components), native icons
  (SF Symbols on iOS, Material Symbols on Android and web), toasts, empty states, loading states
- Responsive layout: a centered column on desktop browsers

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
npm test            # unit tests (validation, dates, Excel export, backup parsing)
npx tsc --noEmit    # type check
npx expo lint       # lint
```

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
  components/   shared UI (member form, password confirmation)
    ui/         design system: Button, Card, TextField, ListRow, Banner, Toast, Icon...
  theme/        colors (light and dark), spacing, text styles
  config/       club details printed on receipts
  db/           database schema, migrations and helpers
  lib/          auth, validation, backup, Excel export, file helpers, receipt HTML
    __tests__/  unit tests
scripts/
  make-icons.js draws the app icon, splash and favicon (node scripts/make-icons.js)
```

## Notes

Built as a learning project with the help of an AI coding assistant (Claude Code). Every feature
was reviewed and tested by hand.
