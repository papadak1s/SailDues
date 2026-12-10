# SailDues

[![CI](https://github.com/papadak1s/SailDues/actions/workflows/ci.yml/badge.svg)](https://github.com/papadak1s/SailDues/actions/workflows/ci.yml)
![Expo SDK 58](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo)
![React Native 0.88](https://img.shields.io/badge/React_Native-0.88-61dafb?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![Platforms](https://img.shields.io/badge/platforms-Android%20%7C%20iOS%20%7C%20Web-0b4f8a)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

**Member dues and receipts for a sailing club.** SailDues keeps the member list, every charge and
payment and each member's balance, and issues numbered PDF receipts. It runs on Android, iOS and in
the browser from one Expo / React Native codebase. All data is stored on the device: there is no
server and no account to create.

Εφαρμογή διαχείρισης συνδρομών και αποδείξεων για ιστιοπλοϊκό όμιλο. Το περιβάλλον της εφαρμογής
είναι στα ελληνικά.

<p>
  <img src="docs/screenshots/members-desktop.jpg" alt="Member list with total owed and recent transactions" width="100%">
</p>
<p>
  <img src="docs/screenshots/member-mobile.jpg" alt="Member card on a phone" width="32%">
  <img src="docs/screenshots/receipt-mobile.jpg" alt="Payment receipt" width="32%">
  <img src="docs/screenshots/members-mobile-dark.jpg" alt="Member list in dark mode" width="32%">
</p>

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Development](#development)
- [Environment variables](#environment-variables)
- [Production builds](#production-builds)
- [Project structure](#project-structure)
- [Security](#security)
- [License](#license)

## Features

- **Members:** add, edit, deactivate and reactivate; search by name, member number or phone
  (accents and case ignored); Greek alphabetical order; email button, plus call and SMS reminder
  buttons on phones
- **Overview:** total owed, filters for active members, debtors and inactive members, and the most
  recent transactions beside the list (under it on phones)
- **Charges** from price plans (1 month, 3 months, annual) with editable prices, or a custom amount
- **Payments** with automatically numbered PDF receipts to print or share
- **Cancelling** a transaction instead of deleting it, so receipt numbering stays intact
- **Backup and restore** to a JSON file, with every record checked before anything is replaced,
  and a reminder when the last backup is old
- **Excel export** (.xlsx) of members and transactions, generated without libraries
- **Exact money:** amounts are stored in cents (whole numbers)
- **Administrator login** with salted PBKDF2 hashes, a lockout after failed attempts, and
  destructive actions confirmed with the password
- **Design:** light and dark mode, shared design system, native icons (SF Symbols on iOS, Material
  Symbols on Android and web), responsive layout, accessible forms and error messages
- **Error handling:** friendly screens for crashes, missing records and a database that cannot open

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | [Expo SDK 58](https://docs.expo.dev/), React Native 0.88, React 19 with the React Compiler |
| Language | TypeScript 6 (strict) |
| Navigation | Expo Router: file-based routes, protected routes for the logged-in administrator |
| Database | expo-sqlite with versioned migrations (SQLite on phones, WebAssembly + OPFS in the browser) |
| Device features | expo-print (PDF receipts), expo-sharing, expo-file-system, expo-document-picker, expo-crypto |
| Web | react-native-web, static export with security headers |
| Tests | Jest with jest-expo; database tests run the real SQL on Node's built-in SQLite |
| Quality | ESLint (eslint-config-expo), GitHub Actions CI (type check, lint, tests) |
| Builds | EAS Build (Android APK, store builds) |

## Getting started

### Requirements

- [Node.js](https://nodejs.org/) 22.13 or newer (CI uses Node 24) and npm
- For phones: the [Expo Go](https://expo.dev/go) app, or an Android emulator / iOS simulator
- For builds only: a free [Expo account](https://expo.dev/signup)

### Install and run

```bash
git clone https://github.com/papadak1s/SailDues.git
cd SailDues
npm install
npm start
```

Then scan the QR code with Expo Go on your phone, or press `w` to open the app in the browser.

### Demo login

| Username           | Password             |
| ------------------ | -------------------- |
| `IstoploikosAdmin` | `IstoploikosKwdikos` |

These credentials are public on purpose so anyone can try the demo, and the app shows a warning in
Settings while they are in use. Production builds make the administrator choose a new password at
the first login (see [Production builds](#production-builds)).

The club details printed on receipts start as fictional demo values and are changed in the app from
Ρυθμίσεις > Στοιχεία ομίλου.

## Development

| Command | What it does |
| --- | --- |
| `npm start` | Starts the Expo dev server (phone, emulator or browser) |
| `npm run web` | Starts the dev server and opens the browser |
| `npm test` | Unit and database tests |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm run export:web` | Builds the static web site into `dist/` |
| `node scripts/make-icons.js` | Redraws the app icon, splash screen and favicon |

GitHub Actions runs the type check, lint and tests on every push and pull request
(`.github/workflows/ci.yml`).

Notes:

- On the web the database lives in the browser, so only one tab can have the app open at a time.
- To try production mode locally, copy `.env.example` to `.env`, set `EXPO_PUBLIC_DEMO=false`
  and restart the dev server.

## Environment variables

The app needs no secrets or API keys. One optional variable changes how it is built; it is
documented in [`.env.example`](.env.example).

| Variable | Default | Meaning |
| --- | --- | --- |
| `EXPO_PUBLIC_DEMO` | `true` | `true`: demo mode with the public password. `false`: the administrator must choose a new password at the first login. |

Locally, put it in a `.env` file (ignored by git). EAS builds set it per profile in `eas.json`.
Every `EXPO_PUBLIC_` value is built into the app, so never use these variables for secrets.

## Production builds

Builds run in the cloud with [EAS](https://docs.expo.dev/build/introduction/); no Android Studio or
Xcode is needed.

```bash
npx eas-cli@latest login
```

| Profile | Command | Result | `EXPO_PUBLIC_DEMO` |
| --- | --- | --- | --- |
| `preview` | `npx eas-cli@latest build -p android --profile preview` | Installable `.apk` for testers | `true` |
| `production` | `npx eas-cli@latest build -p android --profile production` | Store build (`.aab`) | `false` |

### Web

```bash
npm run export:web
```

This creates a static site in `dist/`. Upload it to a static host such as Netlify. The files in
`public/` are copied into `dist/`:

- `_headers` sets the cross-origin headers the in-browser database needs
  (`Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: credentialless`) and the
  security headers (Content-Security-Policy, `X-Content-Type-Options`, `Referrer-Policy`,
  `Permissions-Policy`)
- `_redirects` sends every route to `index.html`, so links like `/member/3` work on refresh

Other hosts need the same headers.

## Project structure

```
src/
  app/            screens (Expo Router: every file is a route, _layout.tsx defines the navigator)
  components/     shared parts: member form, plan picker, recent transactions, web header
    ui/           design system: Button, Card, TextField, ListRow, Banner, Toast, Icon...
  config/         build mode (app.ts) and the demo club details (club.ts)
  db/             migrations, table types and every SQL query (queries.ts)
    __tests__/    database tests
  hooks/          data loading (useFocusQuery), save actions with errors (useAction)
  lib/            auth, password hashing, validation, dates, formatting, backup, Excel, receipts
    __tests__/    unit tests
  theme/          colors (light and dark), spacing, text styles
assets/images/    app icon, splash screen, favicon
docs/screenshots/ images used in this README
public/           files copied into the web build (headers, redirects)
scripts/          make-icons.js
```

## Security

All data stays on the device and nothing is sent anywhere. The login protects the app's screens,
not the stored data, which is not encrypted: use the app on your own device or browser profile.
Backup files contain members' personal data. See [SECURITY.md](SECURITY.md) for details and how to
report a problem.

## License

[MIT](LICENSE)

Built as a learning project with the help of an AI coding assistant (Claude Code). Every feature was
reviewed and tested by hand.
