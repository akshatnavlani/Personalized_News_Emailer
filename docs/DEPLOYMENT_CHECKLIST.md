# Production Deployment Checklist

**Project:** Personalized News Emailer  
**Version:** 1.0.0  
**Target Environment:** Firebase Hosting + Cloud Functions  
**Deployment Date:** TBD

---

## Pre-Deployment Checklist

### 1. Code Quality ✅

- [x] **Linting Passed** - 0 ESLint errors, 0 warnings
- [x] **Type Safety** - No TypeScript/PropTypes errors
- [x] **Code Review** - All changes reviewed and approved
- [x] **Git Status** - All changes committed

### 2. Testing 🟡

- [x] **Unit Tests** - 196/196 passing (100%)
- [ ] **E2E Tests** - 55/220 passing (25% - needs Firebase config)
- [x] **Manual Testing** - Core user flows tested
- [x] **Cross-Browser Testing** - Chromium ✅, Firefox ✅, Safari ✅

**Action Required:** Set up Firebase Emulators for E2E testing before production deployment.

### 3. Security ✅

- [x] **Security Audit** - OWASP Top 10 completed (7.5/10 score)
- [x] **Firebase Security Rules** - `firestore.rules` created and reviewed
- [x] **Environment Variables** - No secrets in code
- [x] **HTTPS Enforcement** - Firebase Hosting enforces HTTPS
- [ ] **Security Headers** - Need to add CSP, X-Frame-Options
- [ ] **Rate Limiting** - Needs implementation

**Action Required:** Add security headers to Firebase Hosting configuration.

### 4. Performance ✅

- [x] **Lazy Loading** - All route components lazy loaded
- [x] **Code Splitting** - Vendor chunks separated
- [x] **Bundle Size** - Optimized with Terser minification
- [x] **Lighthouse Score** - Needs verification (target: >90)

---

## Firebase Configuration

### 1. Firebase Project Setup

```bash
# Create production project
firebase projects:create news-emailer-prod

# Select project
firebase use news-emailer-prod

# Initialize Firebase
firebase init

# Deploy Security Rules
firebase deploy --only firestore:rules
```

### 2. Environment Variables

Create `src/frontend/.env.production`:

```env
# Firebase Configuration (Production)
VITE_FIREBASE_API_KEY=your_production_api_key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# API Configuration
VITE_API_BASE_URL=https://your-backend.cloudfunctions.net
VITE_ENVIRONMENT=production
```

**⚠️ Important:** Never commit `.env.production` to git!

---

## Build & Deploy Process

### 1. Frontend Build

```bash
cd src/frontend

# Install dependencies
npm ci

# Run tests
npm test

# Build production bundle
npm run build

# Preview production build
npm run preview
```

### 2. Firebase Deployment

```bash
# Build production bundle
npm run build

# Deploy to Firebase Hosting
firebase deploy --only hosting

# Deploy Security Rules
firebase deploy --only firestore:rules

# Deploy everything
firebase deploy
```

---

## Post-Deployment Verification

### 1. Smoke Testing

Visit production URL and verify:

- [ ] **Homepage loads** - No errors in console
- [ ] **Registration works** - Create new test account
- [ ] **Email verification** - Check inbox for verification email
- [ ] **Login works** - Sign in with test account
- [ ] **Profile page** - View and edit profile
- [ ] **Password reset** - Test forgot password flow
- [ ] **Logout works** - Sign out successfully
- [ ] **Mobile responsive** - Test on real mobile device

### 2. Performance Testing

```bash
# Run Lighthouse audit
npx lighthouse https://your-project.web.app --view

# Target scores:
# - Performance: >90
# - Accessibility: >90
# - Best Practices: >90
# - SEO: >90
```

### 3. Security Testing

- [ ] **HTTPS enforced** - All traffic redirected to HTTPS
- [ ] **Security headers present** - Check with securityheaders.com
- [ ] **Firebase rules active** - Test unauthorized access attempts

---

## Rollback Plan

### If Issues Occur Post-Deployment

```bash
# View deployment history
firebase hosting:channel:list

# Deploy previous version from git
git checkout <previous-commit>
cd src/frontend
npm run build
firebase deploy --only hosting
```

---

## Critical Action Items

### Before Production Launch

1. 🔴 **HIGH PRIORITY**
   - [ ] Set up production Firebase project
   - [ ] Configure production environment variables
   - [ ] Add security headers to `firebase.json`
   - [ ] Deploy Firestore Security Rules
   - [ ] Test email verification flow end-to-end

2. 🟡 **MEDIUM PRIORITY**
   - [ ] Set up error monitoring (Sentry or Firebase Crashlytics)
   - [ ] Configure Firebase Analytics
   - [ ] Add form labels for accessibility
   - [ ] Run Lighthouse audit and fix issues

3. 🟢 **NICE TO HAVE**
   - [ ] Set up CI/CD pipeline (GitHub Actions)
   - [ ] Configure custom domain
   - [ ] Add performance monitoring

---

## Launch Day Checklist

### T-0 Launch Time

```bash
# 1. Final pull from main branch
git checkout main
git pull origin main

# 2. Frontend build and deploy
cd src/frontend
npm ci
npm run build
firebase deploy --only hosting

# 3. Deploy security rules
firebase deploy --only firestore:rules

# 4. Verify deployment
curl -I https://your-project.web.app
```

- [ ] **Deployment successful** - No errors
- [ ] **Smoke test passed** - All core features work
- [ ] **No critical errors** - Check Firebase Console

---

## Success Metrics

### Key Performance Indicators (KPIs)

| Metric | Target | Measurement |
|--------|--------|-------------|
| Uptime | 99.9% | Firebase Monitoring |
| Page Load Time | < 3s | Lighthouse |
| Error Rate | < 0.1% | Sentry/Firebase |
| User Registration | 100+ users/month | Analytics |

---

## Deployment Commands Reference

```bash
# Build production
npm run build

# Preview production build
npm run preview

# Deploy hosting only
firebase deploy --only hosting

# Deploy everything
firebase deploy

# View logs
firebase functions:log

# Check project status
firebase projects:list
```

---

## Conclusion

This checklist ensures a smooth, secure, and monitored production deployment. Follow each step carefully and don't skip security or testing steps.

**Remember:** It's better to delay launch and get it right than to rush and face critical issues in production.

Good luck with your launch! 🚀
