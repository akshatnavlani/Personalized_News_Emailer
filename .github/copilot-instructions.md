# Personalized News Emailer - AI Agent Instructions

## Project Architecture

This is a **full-stack news aggregation and email delivery system** with:
- **Backend**: Express.js REST API (`src/backend/`) serving RSS feeds, user preferences, and scheduled email delivery
- **Frontend**: React 19 SPA (`src/frontend/`) with Firebase Authentication and Context API state management
- **Data Storage**: Firebase Firestore for user preferences and profiles
- **Email System**: Nodemailer with Gmail SMTP, cron-based scheduling, Handlebars templates

### Key Architectural Decisions
- **No database for articles**: RSS feeds fetched on-demand with in-memory caching (ArticleCache class, 30-min TTL)
- **Monorepo structure**: Backend/frontend in `src/`, shared docs in `docs/`, tests in `tests/`
- **Security-first**: OWASP Top 10 compliance with Helmet.js, rate limiting, env validation (see `docs/SECURITY_IMPLEMENTATION_COMPLETE.md`)
- **Test-driven**: 277 tests (94 backend, 183 frontend), 80%+ coverage enforced

## Critical Developer Workflows

### Starting Development
```bash
# Backend (from src/backend/)
npm run dev              # nodemon on port 3000
npm run dev:e2e          # E2E test mode

# Frontend (from src/frontend/)
npm run dev              # Vite on port 5173
npm run dev:https        # HTTPS mode (requires certs)
```

### Running Tests
```bash
# Backend tests (from src/backend/)
npm run test:unit        # Jest unit tests
npm run test:integration # API integration tests
npm run test:e2e         # Playwright E2E (requires frontend running)

# Frontend tests (from src/frontend/)
npm test                 # Vitest unit tests
npm run test:e2e         # Playwright E2E tests
```

### Environment Setup
**CRITICAL**: Both backend and frontend require `.env` files. Backend will **exit on startup** if required vars are invalid (see `src/backend/src/config/envValidator.js`). Copy `.env.example` files and fill in:
- Backend: Firebase credentials, Gmail SMTP, News API key (optional for RSS-only)
- Frontend: Firebase client config, backend API URL

Reference: `docs/ENVIRONMENT_VARIABLES.md` for all 18 backend + 6 frontend variables.

## Project-Specific Patterns

### Backend Patterns

**Service Layer Architecture**: All business logic in `src/backend/src/services/`, routes are thin controllers
- `preferencesService.js`: 23 functions for CRUD on user preferences (categories, keywords, delivery time)
- `newsAggregatorService.js`: RSS feed fetching + keyword filtering (searches title/description/content)
- `emailService.js` + `emailScheduler.js`: Cron-based digest delivery (runs hourly, checks user schedules)
- `preferenceSummaryService.js`: Generates personalized email headers/footers with keyword match badges

**Keyword Filtering**: Users get 5-30 articles/email based on category count + keyword usage (see `getRecommendedArticleCount()` in preferenceSummaryService)

**Rate Limiting**: Tiered rate limits per endpoint type (API: 100/15min, Auth: 5/15min, Email: 10/hr, RSS: 30/5min). Environment-aware: relaxed in E2E, strict in production (see `src/backend/src/middleware/rateLimiter.js`)

**Security Headers**: Helmet.js CSP configured in `src/backend/src/middleware/security.js`. HTTPS enforced in production with HSTS preload.

### Frontend Patterns

**Context + Custom Hooks**: Three main contexts exported from `src/frontend/src/contexts/`:
- `AuthContext`: Firebase auth state, 30-min session timeout with activity tracking
- `NewsContext`: Manages article fetching, category filtering, loading states
- `ToastContext`: Toast notifications (replaces window.alert)

**Service Layer**: All API calls in `src/frontend/src/services/` return `{ success, data/error }` envelope pattern. Example:
```javascript
// preferencesService.js
export const saveUserPreferences = async (uid, preferences) => {
  const response = await api.post(`/user/preferences/${uid}`, preferences);
  return { success: true, data: response.data };
};
```

**Component Organization**:
- `pages/`: Route components (Profile, Preferences, VerificationSuccess)
- `components/auth/`: Auth forms (LoginForm, RegisterForm, ForgotPasswordForm, EmailVerificationChecker)
- `components/news/`: News display (NewsFeed, NewsCard, CategoryFilter)
- `components/ui/`: Reusable primitives (Button, Input, Toast, LoadingSpinner)

**Protected Routes**: Use `ProtectedRoute` wrapper in `App.jsx` - checks `isAuthenticated` from AuthContext, shows LoadingSpinner during auth state resolution

### Testing Conventions

**Backend**: Jest with `testEnvironment: "node"`, tests in `tests/backend/{unit,integration,e2e}/`
- Mock Firebase Admin SDK in tests (see `tests/backend/unit/__mocks__/`)
- Integration tests use supertest against live Express app
- E2E tests run Playwright against `npm run dev:e2e` server

**Frontend**: Vitest + Testing Library for units, Playwright for E2E
- Mock Firebase Auth in tests (see `src/frontend/vitest.setup.js`)
- Use `render()` from `@testing-library/react` with context providers
- E2E tests in `src/frontend/test-results/` (run via `npm run test:e2e`)

**Coverage Requirements**: 75%+ for all test types (unit, integration, E2E) across statement/line/function/branch metrics

## Integration Points

**Firebase Services**:
- **Auth**: Frontend uses Firebase SDK directly (`src/frontend/src/config/firebase.js`)
- **Firestore**: Backend uses Admin SDK for user preferences collection (`src/backend/src/config/firebase.js`)
- **No Firebase Auth on backend**: Backend trusts authenticated frontend, validates UIDs in API calls

**RSS Feeds**: 12 categories from Hindustan Times feeds (see `src/backend/src/models/rssFeeds.js`). New sources are planned as separate feature additions on dedicated branches.

**Email Delivery**: Gmail SMTP with OAuth2 (preferred) or app password. Cron job in `emailScheduler.js` runs `:00` of every hour, filters users by delivery time + active subscription status, sends via Handlebars template (`src/backend/src/templates/newsDigest.hbs`)

**Authentication Model**: Backend trusts UIDs from authenticated frontend without JWT tokens. This trust model is intentional for project scope - do not add JWT validation.

## File Navigation Shortcuts

**Finding user preference logic**: Start at `src/frontend/src/pages/Preferences.jsx` (UI) → `src/frontend/src/services/preferencesService.js` (API) → `src/backend/src/routes/userRoutes.js` (endpoints) → `src/backend/src/services/preferencesService.js` (business logic)

**Debugging email delivery**: Check `src/backend/logs/` for cron job output, validate `emailScheduler.js` cron pattern, ensure user `deliveryTime` format is "HH:mm"

**Authentication flow**: `src/frontend/src/components/auth/LoginForm.jsx` → `src/frontend/src/services/authService.js` (Firebase methods) → `src/frontend/src/contexts/AuthContext.jsx` (state management)

## Common Pitfalls

- **Backend won't start**: Missing/invalid `.env` vars. Run `validateOrThrow()` from `envValidator.js` to see detailed errors
- **CORS errors**: Add origin to `ALLOWED_ORIGINS` env var (comma-separated list)
- **Firebase auth not persisting**: Check `SESSION_TIMEOUT` in AuthContext (default 30min), verify `rememberMe` localStorage handling
- **Tests timing out**: Backend E2E tests require `E2E_TEST=true` env var to relax rate limits (100x normal)
- **Email not sending**: Validate Gmail "App Password" (not account password), check `EMAIL_FROM` format includes name and email

## Deployment Notes

Production deploys via Firebase Hosting (frontend) + Render/Railway (backend). Reference:
- `docs/PRODUCTION_DEPLOYMENT_GUIDE.md`: Complete deployment checklist
- `docs/DEPLOYMENT_CHECKLIST.md`: Pre-deployment security audit
- `firebase.json`: Hosting config with security headers, SPA rewrites

**HTTPS Required**: Production backend must use `USE_HTTPS=true` with valid certs (see `scripts/generate-certs.sh` for local dev certs)

## Documentation Standards

All features documented in `docs/` with checkpoint-based progress tracking (see `CHECKPOINT_[1-5]_*.md` files). When implementing new features:
1. Create `CHECKPOINT_N_FEATURE_NAME.md` with status, tests, files created
2. Update `ROADMAP.md` with progress metrics
3. Add tests before marking checkpoint complete
4. Document env vars in `ENVIRONMENT_VARIABLES.md` if added
