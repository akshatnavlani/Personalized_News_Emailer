# Personalized News Emailer ("Daily Brief")

A full-stack news platform: users pick categories and keywords, read a live feed
on the web, and receive a personalized email digest at the time they choose.
Articles come from 12 RSS categories, are deduplicated and cached, filtered per
user, rendered into an HTML email with Handlebars and sent by a scheduler.

Built as a team project for PES University's UE23CS341A course (Project P56, 2025),
then extended with security fixes, Firebase emulator tests and deploy configs.

## Contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Setup guide](#setup-guide)
- [Run guide](#run-guide)
- [Testing](#testing)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Known issues](#known-issues)
- [Team](#team)

## Features

**For readers**
- Sign up / sign in with email and password or Google (Firebase Auth), email
  verification, password reset, "remember me".
- Live news feed, browsable by category.
- Digest preferences: categories, sources, keywords, daily or weekly delivery,
  delivery time, number of articles, pause / resume / unsubscribe.
- **Digest preview**: the exact email the scheduler would send, rendered live in a
  sandboxed iframe, with a desktop / mobile toggle.
- Light and dark theme, responsive down to 375 px wide.

**For admins**
- Dashboard for users (disable, delete, promote / demote admins), news sources,
  category sync and an audit log of every admin action.

**Under the hood**
- RSS ingest from 12 categories (Hindustan Times, The Hindu), deduplication by
  normalized title, 15-minute in-memory article cache.
- Email scheduler (`node-cron`, every minute) sending Handlebars-templated digests
  through Nodemailer, with one-click `List-Unsubscribe` headers.
- Security middleware: Helmet, CSP with per-request nonces, CORS allow-list,
  input sanitization against XSS, per-route rate limits, Firebase ID-token checks
  with owner / admin guards, and Firestore security rules.

## Architecture

```
 React SPA (Vite) ──fetch + Firebase ID token──▶ Express API ──▶ Firestore
      │                                           │  ├─ RSS service ─▶ 12 RSS feeds
      └─ Firebase Auth (sign-in, tokens)          │  │   └─ dedup + 15-min cache
                                                  │  ├─ preferences / admin routes
                                                  │  └─ scheduler (node-cron)
                                                  │        └─ Handlebars + Nodemailer ─▶ SMTP
```

Digest flow: scheduler finds users due now → fetch their categories in parallel →
keyword filter → dedup → newest first → top N → render template → send → record
`lastEmailSent`.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite 7, React Router, plain CSS + Tailwind v4 (admin screens), Firebase JS SDK |
| Backend | Node.js 20, Express 5, firebase-admin, rss-parser, node-cron, Nodemailer, Handlebars, date-fns |
| Security | Helmet, CSP nonces, sanitize-html, express-rate-limit, CORS |
| Data & auth | Firebase Authentication, Cloud Firestore (+ security rules) |
| Testing | Jest 30 + Supertest, Vitest 4 + Testing Library, Playwright 1.56, Firebase Emulator Suite |
| CI / deploy | GitHub Actions, Docker, Railway (API), Vercel (web) |

## Setup guide

### Prerequisites

- **Node.js 20+** and npm
- **Java 11+**, only for the local Firebase emulators
- No Firebase account is needed to run locally

### 1. Install dependencies

```bash
git clone https://github.com/akshatnavlani/Personalized_News_Emailer.git
cd Personalized_News_Emailer
cd src/backend  && npm install
cd ../frontend  && npm install
cd ../../tests  && npm install    # test tooling, including firebase-tools for the emulators
```

### 2. Create the env files

```bash
cp src/backend/.env.example  src/backend/.env
cp src/frontend/.env.example src/frontend/.env
```

The emulator values in both files work as they are. In `src/backend/.env`,
uncomment the "option A" (emulator) lines.

### 3. (Optional) Use a real Firebase project instead

Fill in "option B" in `src/backend/.env` (`FIREBASE_PROJECT_ID`,
`FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` from a service account), the
`VITE_FIREBASE_*` web config in `src/frontend/.env`, set
`VITE_USE_FIREBASE_EMULATOR=false`, and deploy the rules with
`firebase deploy --only firestore:rules`.

To send real emails, also set `EMAIL_SERVICE`, `EMAIL_USER` and `EMAIL_PASSWORD`
(for Gmail, an app password) in `src/backend/.env`.

## Run guide

Use three terminals, started in this order:

```bash
# 1. Firebase Auth (:9099) + Firestore (:8080) emulators
cd tests && npm run emulators

# 2. API on http://localhost:3000
cd src/backend && npm run dev

# 3. Web app on http://localhost:5173
cd src/frontend && npm run dev
```

Then open http://localhost:5173 and register any made-up account. The
emulator prints email-verification links in terminal 1 instead of sending them.
Emulator data lives in memory, so accounts disappear when the emulators stop.

To use the admin dashboard, promote your account, then sign out and back in:

```bash
cd src/backend && node src/scripts/makeAdmin.js <the-email-you-registered>
```

Without any Firebase settings the API still starts in **RSS-only mode**: the news
feed works from `src/backend/src/config/rssFeeds.js`, but accounts and
preferences need Firestore.

**Stopping on Windows:** Ctrl+C in each terminal. If a port stays busy afterwards:

```powershell
Get-NetTCPConnection -State Listen -LocalPort 3000,5173,8080,9099 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

## Testing

| Suite | Command | Needs running |
|---|---|---|
| Backend unit (Jest, firebase-admin mocked) | `cd src/backend && npm run test:unit` | nothing |
| Backend integration (Supertest) | `cd src/backend && npm run test:integration` | nothing |
| Backend against the emulators (real SDK, rules enforced) | `cd src/backend && npm run test:emulator` | emulators |
| Whole-backend coverage | `cd src/backend && npm run test:coverage:all` | emulators |
| Frontend unit (Vitest) | `cd tests && npm run test:frontend:unit` | nothing |
| Frontend integration (Vitest) | `cd tests && npm run test:frontend:integration` | nothing |
| Frontend E2E (Playwright, 5 browser profiles) | `cd tests && npm run test:frontend:e2e` | emulators + API started with `E2E_TEST=true` |
| Backend API E2E (Playwright) | `cd tests && npm run test:backend:e2e` | emulators + API |

Last measured results:

- **Backend:** 1,234 unit + integration tests and 52 emulator tests passing.
- **Frontend:** 604 unit + 98 integration tests passing.
- **E2E:** 83 scenarios × 5 profiles (Chromium, Firefox, WebKit, Pixel 5,
  iPhone 12) = 415 runs; 411 passed in the last full run, the 4 failures were
  WebKit timeouts under parallel load.
- **Coverage** over every backend file: 75.0% statements, 75.1% lines,
  71.2% branches, 84.7% functions.

`E2E_TEST=true` raises the API rate limits so the E2E traffic is not rejected
with 429s.

## Deployment

Frontend on **Vercel**, API on **Railway**, auth and data on **Firebase**.

### Firebase

1. Create a project; enable Authentication (Email/Password, Google) and Firestore.
2. Deploy the rules: `firebase deploy --only firestore:rules`.
3. Service accounts → generate a private key (for the API).
4. Add a Web app and copy its config (for the frontend).
5. Authentication → Settings → Authorized domains → add the Vercel domain.

### API on Railway (`src/backend/Dockerfile`, `src/backend/railway.json`)

Deploy from GitHub with the service root directory set to `src/backend`. Railway
builds the Dockerfile and health-checks `GET /health`. Variables:

```
NODE_ENV=production
TRUST_PROXY=1
FIREBASE_PROJECT_ID=...  FIREBASE_CLIENT_EMAIL=...  FIREBASE_PRIVATE_KEY=...
ALLOWED_ORIGINS=https://<your-app>.vercel.app
FRONTEND_URL=https://<your-app>.vercel.app
BACKEND_URL=https://<your-service>.up.railway.app
EMAIL_SERVICE=gmail  EMAIL_USER=...  EMAIL_PASSWORD=...  FROM_EMAIL=...  FROM_NAME=...
```

`PORT` is injected by Railway. The scheduler starts with the server, which is why
the API runs on a long-lived container rather than serverless functions.

### Web app on Vercel (`src/frontend/vercel.json`)

Import the repo with root directory `src/frontend` (Vite, `npm run build`,
output `dist`). `vercel.json` adds the SPA rewrite and security headers. Variables:

```
VITE_FIREBASE_API_KEY=...  VITE_FIREBASE_AUTH_DOMAIN=...  VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...  VITE_FIREBASE_MESSAGING_SENDER_ID=...  VITE_FIREBASE_APP_ID=...
VITE_USE_FIREBASE_EMULATOR=false
VITE_API_BASE_URL=https://<your-service>.up.railway.app/api/news
VITE_PREFERENCES_API_BASE_URL=https://<your-service>.up.railway.app
```

### CI

`.github/workflows/ci-cd.yml` builds both apps, then runs unit + integration
tests, the emulator suite, ESLint, `npm audit` and Playwright (Chromium) in
parallel, and packages a build artifact on `main`.

## Project structure

```
├── src/
│   ├── backend/
│   │   ├── src/
│   │   │   ├── config/        RSS feed list, Firebase init, env validation
│   │   │   ├── middleware/    auth, CSP, XSS, rate limits, caching
│   │   │   ├── routes/        news, user, admin, email, scheduler, ...
│   │   │   ├── services/      RSS, aggregation, preferences, email, scheduler, ...
│   │   │   ├── templates/     Handlebars email templates
│   │   │   ├── scripts/       makeAdmin.js and other CLI helpers
│   │   │   └── server.js
│   │   ├── Dockerfile, railway.json
│   │   └── package.json
│   └── frontend/
│       ├── src/               pages, components, contexts, hooks, services
│       ├── vercel.json
│       └── package.json
├── tests/
│   ├── backend/               unit, integration, emulator, e2e
│   ├── frontend/              unit, integration, e2e (Playwright)
│   ├── load/                  k6 scripts
│   └── package.json           Jest, Vitest, Playwright, firebase-tools
├── docs/                      security audit, playbook, checkpoints
├── firestore.rules, firebase.json
└── .github/workflows/ci-cd.yml
```

## Known issues

- Unsubscribe links use the raw uid; a signed, expiring token would be safer.
- `POST /api/news/cache/clear` and the `/api/scheduler/*` start/stop endpoints are
  not behind admin auth.
- The scheduler compares server-local time, ignores each user's timezone, and reads
  every user once a minute; at scale it should query only users who are due.
- E2E tests in CI are non-blocking and do not start the emulators or the API.
- Four old unit suites were written against an earlier API and stay skipped; the
  emulator suite covers that code instead.

## Team

Course: UE23CS341A, PES University (EC campus, AIML, section A, 5th semester, 2025).

- [@akshatnavlani](https://github.com/akshatnavlani): Scrum Master
- [@tanisha0804](https://github.com/tanisha0804): Developer
- [@eesha21](https://github.com/eesha21): Developer
- [@himank14](https://github.com/himank14): Developer

Teaching assistants: [@ApekshaMathapati](https://github.com/ApekshaMathapati),
[@swathanthrashree](https://github.com/swathanthrashree),
[@Neha20704](https://github.com/Neha20704),
[@atulpatra28](https://github.com/atulpatra28),
[@arpitguptaitis](https://github.com/arpitguptaitis).

## License

Developed for educational purposes as part of the PES University UE23CS341A
curriculum.
