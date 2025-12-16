# Personalized News Emailer

**Project ID:** P56  
**Course:** UE23CS341A  
**Academic Year:** 2025  
**Semester:** 5th Sem  
**Campus:** EC  
**Branch:** AIML  
**Section:** A  
**Team:** Tanisha Jain

## 📋 Project Description

A subscription service where users select topics and receive a daily digest email (mocked) compiled from selected news sources. The project uses topic-preference storage, digest-generation jobs, and email-templating stubs.

This repository contains the source code and documentation for the Personalized News Emailer project, developed as part of the UE23CS341A course at PES University.

## ✨ Features

### User Authentication
- ✅ Email/Password registration and login
- ✅ Password strength indicator
- ✅ Email verification
- ✅ Forgot password functionality
- ✅ Remember Me option
- ✅ Session persistence
- ✅ Protected routes

### User Profile Management
- ✅ View and edit profile information
- ✅ Change password
- ✅ Update display name
- ✅ Profile picture support (ready for implementation)

### UI/UX Features
- ✅ Responsive design (mobile & desktop)
- ✅ Loading states and skeletons
- ✅ Toast notifications
- ✅ Error boundary for graceful error handling
- ✅ Form validation
- ✅ Password visibility toggle
- ✅ Smooth animations
- ✅ Accessible design (keyboard navigation, ARIA labels)

### Technical Features
- ✅ React 19 with modern hooks
- ✅ React Router for navigation
- ✅ Firebase Authentication
- ✅ Firestore for data storage
- ✅ Context API for state management
- ✅ Custom hooks (useAuth, useToast)
- ✅ Code splitting and lazy loading
- ✅ Optimized production builds
- ✅ Comprehensive test coverage (90%+ E2E pass rate)

## 🧑‍💻 Development Team (Tanisha Jain)

- [@akshatnavlani](https://github.com/akshatnavlani) - Scrum Master
- [@tanisha0804](https://github.com/tanisha0804) - Developer Team
- [@eesha21](https://github.com/eesha21) - Developer Team
- [@himank14](https://github.com/himank14) - Developer Team

## 👨‍🏫 Teaching Assistant

- [@ApekshaMathapati](https://github.com/ApekshaMathapati)
- [@swathanthrashree](https://github.com/swathanthrashree)
- [@Neha20704](https://github.com/Neha20704)
- [@atulpatra28](https://github.com/atulpatra28)
- [@arpitguptaitis](https://github.com/arpitguptaitis)

## 👨‍⚖️ Faculty Supervisor

- *No valid faculty GitHub username found*


## 🚀 Getting Started

### Prerequisites
- Node.js 20+ and npm
- Java 11+ (only for the local Firebase emulators)
- No Firebase account is needed for local development

### Install
```bash
cd src/backend  && npm install
cd ../frontend  && npm install
cd ../../tests  && npm install   # test tooling, incl. firebase-tools for the emulators
```

### Run locally (no real Firebase keys)

The app runs against the Firebase **Auth + Firestore emulators** with a `demo-*`
project id, so nothing touches a real Firebase project.

1. Copy the env templates (the emulator values in them are ready to use; uncomment
   the "option A" lines in the backend file):
   ```bash
   cp src/backend/.env.example  src/backend/.env
   cp src/frontend/.env.example src/frontend/.env
   ```
2. Start the emulators (terminal 1):
   ```bash
   cd tests && npm run emulators        # Auth :9099, Firestore :8080
   ```
3. Start the API (terminal 2) and the web app (terminal 3):
   ```bash
   cd src/backend  && npm run dev       # http://localhost:3000
   cd src/frontend && npm run dev       # http://localhost:5173
   ```
4. Register an account in the web app, then make it an admin if you want the
   admin dashboard:
   ```bash
   cd src/backend && node src/scripts/makeAdmin.js <the-email-you-registered>
   ```
   Emulator data is in memory, so accounts are gone when the emulators stop.

Without any Firebase settings the backend still starts in **RSS-only mode**: the
news API works from the built-in feed list in `src/backend/src/config/rssFeeds.js`
(12 categories, Hindustan Times + The Hindu); user and admin features need Firestore.

### Using a real Firebase project
Fill in "option B" in `src/backend/.env.example` (service-account
`FIREBASE_PROJECT_ID`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_CLIENT_EMAIL`) and the
`VITE_FIREBASE_*` web config in `src/frontend/.env`, set
`VITE_USE_FIREBASE_EMULATOR=false`, and deploy the rules with
`firebase deploy --only firestore:rules`.

### Running Tests

| Suite | Command | Needs |
|---|---|---|
| Backend unit + integration (Jest, firebase-admin mocked) | `cd src/backend && npm run test:unit` / `npm run test:integration` | nothing |
| Backend against Firebase emulators (Jest, real SDK) | `cd src/backend && npm run test:emulator` | emulators running |
| Whole-backend coverage over every file in `src/` | `cd src/backend && npm run test:coverage:all` | emulators running |
| Frontend unit (Vitest + Testing Library) | `cd src/frontend && npm test` | nothing |
| Frontend E2E (Playwright, 5 browser profiles) | `cd tests && npm run test:frontend:e2e` | emulators + backend running |

## 📁 Project Structure

```
PESU_EC_AIML_A_P56_Personalized_News_Emailer_Tanisha-Jain/
├── src/
│   ├── frontend/              # React frontend application
│   │   ├── src/
│   │   │   ├── components/    # Reusable React components
│   │   │   │   ├── auth/      # Authentication components
│   │   │   │   └── ui/        # UI components (Button, Input, etc.)
│   │   │   ├── contexts/      # React Context providers
│   │   │   ├── hooks/         # Custom React hooks
│   │   │   ├── pages/         # Page components
│   │   │   ├── config/        # Configuration files
│   │   │   ├── App.jsx        # Main App component
│   │   │   └── main.jsx       # Entry point
│   │   ├── public/            # Static assets
│   │   ├── package.json       # Frontend dependencies
│   │   ├── vite.config.js     # Vite configuration
│   │   └── playwright.config.cjs # E2E test configuration
│   │
│   └── backend/               # Node.js backend (if applicable)
│       ├── src/
│       │   └── server.js
│       └── package.json
│
├── tests/
│   ├── frontend/
│   │   ├── unit/              # Unit tests
│   │   ├── integration/       # Integration tests
│   │   └── e2e/               # End-to-end tests (Playwright)
│   └── backend/
│       ├── unit/
│       └── integration/
│
├── docs/                      # Documentation
│   ├── SECURITY_AUDIT.md      # Security audit report
│   ├── CHECKPOINT_4.md        # Checkpoint 4 documentation
│   └── ...
│
├── coverage/                  # Test coverage reports
├── firestore.rules            # Firebase Security Rules
├── firebase.json              # Firebase configuration
├── README.md                  # This file
└── .github/                   # GitHub workflows and templates
```

## 🛠️ Development Guidelines

### Branching Strategy
- `main`: Production-ready code
- `develop`: Development branch
- `feature/*`: Feature branches
- `bugfix/*`: Bug fix branches

### Commit Messages
Follow conventional commit format:
- `feat:` New features
- `fix:` Bug fixes
- `docs:` Documentation changes
- `style:` Code style changes
- `refactor:` Code refactoring
- `test:` Test-related changes

### Code Review Process
1. Create feature branch from `develop`
2. Make changes and commit
3. Create Pull Request to `develop`
4. Request review from team members
5. Merge after approval

## 📚 Documentation

- [Security Audit Report](docs/SECURITY_AUDIT.md)
- [Checkpoint 4 Documentation](docs/CHECKPOINT_4.md)
- User Guide (Coming soon)
- API Documentation (Coming soon)

## 🚀 Deployment

Frontend on **Vercel**, backend API on **Railway**, data and auth on **Firebase**.

### 1. Firebase (production project)
1. Create a Firebase project; enable Authentication → Email/Password and Firestore.
2. Deploy the security rules: `firebase deploy --only firestore:rules`.
3. Project settings → Service accounts → generate a private key (for the backend).
4. Project settings → General → add a Web app and copy its config (for the frontend).
5. Authentication → Settings → Authorized domains → add your Vercel domain.

### 2. Backend on Railway (`src/backend/Dockerfile`, `src/backend/railway.json`)
1. New project → Deploy from GitHub repo → set the service's **root directory** to `src/backend`.
   Railway picks up `railway.json`, builds the Dockerfile and health-checks `GET /health`.
2. Variables:
   ```
   NODE_ENV=production
   TRUST_PROXY=1                      # so rate limiting sees real client IPs
   FIREBASE_PROJECT_ID=...
   FIREBASE_CLIENT_EMAIL=...
   FIREBASE_PRIVATE_KEY=...           # paste with \n escapes; the server unescapes them
   ALLOWED_ORIGINS=https://<your-app>.vercel.app
   FRONTEND_URL=https://<your-app>.vercel.app
   BACKEND_URL=https://<your-service>.up.railway.app
   EMAIL_SERVICE=gmail                # plus EMAIL_USER / EMAIL_PASSWORD (an app password)
   FROM_EMAIL=... FROM_NAME=...
   ```
   `PORT` is injected by Railway. The email scheduler starts with the server.

### 3. Frontend on Vercel (`src/frontend/vercel.json`)
1. Import the repo → **Root Directory** `src/frontend` (framework: Vite; build `npm run build`, output `dist`).
   `vercel.json` adds the SPA rewrite to `index.html` and security headers.
2. Environment variables:
   ```
   VITE_FIREBASE_API_KEY=... VITE_FIREBASE_AUTH_DOMAIN=... VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=... VITE_FIREBASE_MESSAGING_SENDER_ID=... VITE_FIREBASE_APP_ID=...
   VITE_USE_FIREBASE_EMULATOR=false
   VITE_API_BASE_URL=https://<your-service>.up.railway.app/api/news
   VITE_PREFERENCES_API_BASE_URL=https://<your-service>.up.railway.app
   ```
3. Redeploy the backend if the Vercel URL changed (it must be in `ALLOWED_ORIGINS`).

### Pre-deployment checklist
- [ ] `npm run lint` and `npm run build` pass in both `src/frontend` and `src/backend`
- [ ] Backend and frontend unit tests pass; emulator suite passes
- [ ] Firestore rules deployed; Vercel domain added to Firebase authorized domains
- [ ] `GET https://<backend>/health` returns 200 after deploy

## 🐛 Known Issues

- Unsubscribe links use the raw uid (`/api/user/unsubscribe/:uid`); a signed, expiring token would stop people unsubscribing others.
- E2E tests in CI are non-blocking and need the emulators + backend to be started first.
- Four old unit suites (category sync, role management, admin audit, user management) were written against an earlier API and stay skipped; the same code is covered by the emulator suite instead.

## 🧪 Testing

### Test Suite Overview (measured 16 Dec 2025)
- **Backend Jest:** 1,234 unit + integration tests (firebase-admin mocked) and 52 tests against the Firebase emulators (admin API, preference flow, Firestore rules)
- **Frontend Vitest:** 604 unit + 98 integration tests
- **Playwright E2E:** 83 scenarios × 5 browser profiles = 415 runs (411 passed in the last full run; the 4 failures were WebKit timeouts under parallel load). Start the backend with `E2E_TEST=true` so the rate limiter allows the test traffic.
- **Backend coverage** over every file in `src/` (`npm run test:coverage:all`): 75.0% statements, 75.1% lines, 71.2% branches, 84.7% functions

### Running Tests

```bash
cd src/frontend

# Run all unit and integration tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with UI
npm run test:ui

# Generate coverage report
npm run test:coverage

# Run E2E tests
npm run test:e2e

# Run E2E tests with Playwright UI
npm run test:e2e:ui
```

### Browser Testing
E2E tests run on:
- Desktop: Chrome, Firefox, Safari
- Mobile: Chrome (Pixel 5), Safari (iPhone 12)

## 🔒 Security

### Security Features
- Firebase Authentication (Email/Password)
- Password strength validation
- Email verification required
- Protected routes with auth guards
- XSS protection (React auto-escaping)
- Firestore Security Rules implemented
- HTTPS enforced in production
- Console.log removal in production builds

### Security Audit
See [SECURITY_AUDIT.md](docs/SECURITY_AUDIT.md) for detailed security assessment.

**Security Score:** 7.5/10 (GOOD)

## ⚡ Performance

### Optimizations Implemented
- Code splitting with React.lazy()
- Route-based lazy loading
- Manual chunk splitting (React/Firebase vendors)
- Minification and tree-shaking
- Console.log removal in production
- Optimized bundle sizes

### Performance Metrics
- Initial load time: <3 seconds
- Lighthouse score target: 90+
- Bundle size optimized with Vite

## 📄 License

This project is developed for educational purposes as part of the PES University UE23CS341A curriculum.

---

**Course:** UE23CS341A  
**Institution:** PES University  
**Academic Year:** 2025  
**Semester:** 5th Sem
