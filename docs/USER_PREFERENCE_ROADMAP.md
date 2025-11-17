# User Preference Management Feature - 5 Checkpoint Roadmap

**Feature Branch:** `feature/user-preference-management`  
**Start Date:** November 9, 2025  
**Status:** 🟡 In Progress

---

## 📋 User Stories

### Story 1: Category Preference Management
**As a user, I want to select my preferred news categories, so the system knows what news to deliver**

- 1.1 Develop preference management UI page (50% complete, needs backend integration)
- 1.2 Implement backend data model to save preferred categories

### Story 2: Custom Keywords Management
**As a user, I want to add custom keywords as topics of interest, so I can receive highly specific news**

- 2.1 Implement UI for adding/managing custom keywords
- 2.2 Integrate keywords into the user profile data model

---

## 🎯 5-Checkpoint Implementation Plan

### ✅ Checkpoint 1: Backend Foundation & Data Model
**Goal:** Set up Firebase Firestore with proper data structure and test backend APIs

**Tasks:**
1. Configure Firebase Admin SDK in backend
2. Update preferencesService with full CRUD operations
3. Create validation for categories (must match RSS feed categories)
4. Add keyword validation and parsing
5. Write unit tests for preferencesService
6. Test API endpoints manually with Postman/curl

**Deliverables:**
- Firebase Admin SDK configured and initialized
- PreferencesService fully tested with validation
- API endpoints working (GET, PUT, PATCH)
- Unit tests passing (10-15 tests)

**Commit Message:** `feat: implement backend preference management with Firestore integration`

**User Action Required:**
- ✅ Set up Firebase project (if not done)
- ✅ Generate Firebase Admin SDK private key
- ✅ Add credentials to `.env` file

---

### 🔵 Checkpoint 2: Frontend Service Layer
**Goal:** Create frontend service to communicate with backend API

**Tasks:**
1. Create `src/frontend/src/services/preferencesService.js`
2. Implement API methods:
   - `getUserPreferences(uid)`
   - `saveUserPreferences(uid, preferences)`
   - `updateUserPreferences(uid, updates)`
3. Add error handling and validation
4. Create custom hook `usePreferences` for state management
5. Write unit tests for preferences service

**Deliverables:**
- PreferencesService with API integration
- Custom React hook for preferences
- Error handling and loading states
- Unit tests passing (8-10 tests)

**Commit Message:** `feat: add frontend preferences service and custom hook`

**User Action Required:** None

---

### 🔵 Checkpoint 3: UI Integration - Category Management
**Goal:** Connect Preferences UI to backend and enable category saving

**Tasks:**
1. Update Preferences.jsx to use actual RSS categories
2. Integrate usePreferences hook
3. Load user preferences on component mount
4. Implement save functionality with backend API
5. Add loading states and error handling
6. Update UI to show success/error messages
7. Write component tests

**Deliverables:**
- Working category selection and saving
- Real-time feedback (loading, success, errors)
- Data persistence in Firestore
- Component tests passing (5-8 tests)

**Commit Message:** `feat: integrate category preference management with backend`

**User Action Required:**
- ✅ Test in browser: Select categories and save
- ✅ Verify data in Firebase Console

---

### 🔵 Checkpoint 4: Keywords Management UI
**Goal:** Build complete keyword management interface with validation

**Tasks:**
1. Create KeywordManager component:
   - Add keyword input with validation
   - Display keywords as removable chips/tags
   - Duplicate prevention
   - Character limit (e.g., 100 chars per keyword)
2. Integrate with Preferences page
3. Add keyword suggestions based on selected categories
4. Implement keyword persistence
5. Write component tests for KeywordManager
6. Add E2E tests for complete preference flow

**Deliverables:**
- KeywordManager component with chip UI
- Keyword validation (no duplicates, length limits)
- Integrated with preferences saving
- Component tests (5-7 tests)
- E2E tests (3-5 tests)

**Commit Message:** `feat: add keyword management with chip-based UI`

**User Action Required:**
- ✅ Test keyword addition/removal
- ✅ Test saving preferences with keywords
- ✅ Verify keywords are used in email filtering

---

### 🔵 Checkpoint 5: Email Integration & Testing
**Goal:** Integrate preferences with email scheduler and comprehensive testing

**Tasks:**
1. Update emailScheduler to fetch user preferences
2. Modify newsAggregatorService to use user keywords
3. Update email digest template to show selected categories
4. Add preference summary in email footer
5. Create "Update Preferences" link in emails
6. Write integration tests:
   - Email scheduler with preferences
   - News filtering with keywords
   - End-to-end email delivery flow
7. Update documentation
8. Performance testing (100+ users)

**Deliverables:**
- Preferences fully integrated with email delivery
- Emails filtered by user categories and keywords
- Integration tests passing (8-10 tests)
- Documentation updated
- Feature complete and production-ready

**Commit Message:** `feat: integrate user preferences with email delivery system`

**User Action Required:**
- ✅ Send test email to your account
- ✅ Verify email contains only selected categories
- ✅ Verify keyword filtering works
- ✅ Test unsubscribe functionality

---

## 📊 Available RSS Categories

Based on `src/backend/src/config/rssFeeds.js`, we have **12 categories**:

1. `business` - Business news
2. `technology` - Technology updates
3. `sports` - Sports coverage
4. `entertainment` - Entertainment news
5. `lifestyle` - Lifestyle articles
6. `india` - India news
7. `world` - World news
8. `cricket` - Cricket coverage
9. `education` - Education news
10. `opinion` - Opinion pieces
11. `cities` - City news
12. `astrology` - Astrology

**Note:** Frontend currently has outdated categories. We'll sync them in Checkpoint 3.

---

## 🧪 Testing Strategy

### Unit Tests (Target: 40+ tests)
- PreferencesService backend (10-15 tests)
- PreferencesService frontend (8-10 tests)
- usePreferences hook (5-7 tests)
- KeywordManager component (5-7 tests)
- Preferences page component (5-8 tests)

### Integration Tests (Target: 10-15 tests)
- API endpoints with Firestore
- Email scheduler with preferences
- News filtering with keywords
- Complete preference flow

### E2E Tests (Target: 8-10 tests)
- User registration → preference setup
- Update preferences → save → verify
- Preference changes → email delivery
- Keyword filtering in email

---

## 📝 Data Model

### Firestore Structure
```javascript
users/{uid}/preferences/settings
{
  // Selected categories (must match RSS_FEEDS keys)
  categories: ['business', 'technology', 'sports'],
  
  // Custom keywords for filtering
  keywords: ['AI', 'climate change', 'startup'],
  
  // Email delivery settings
  frequency: 'daily',          // 'daily' | 'weekly'
  deliveryTime: '08:00',       // HH:MM format
  timezone: 'Asia/Kolkata',    // User timezone
  
  // Subscription status
  isSubscribed: true,
  
  // Metadata
  createdAt: timestamp,
  updatedAt: timestamp,
  lastEmailSent: timestamp
}
```

### Validation Rules
- **categories:** Array, min 1, max 12, must match RSS_FEEDS keys
- **keywords:** Array of strings, max 20 keywords, max 50 chars each
- **frequency:** 'daily' | 'weekly'
- **deliveryTime:** Valid time string HH:MM (00:00 to 23:59)
- **isSubscribed:** Boolean

---

## 🔒 Security Considerations

1. **Authentication:** Verify JWT token before accessing preferences
2. **Authorization:** Users can only access their own preferences
3. **Firestore Rules:** Enforce user ownership (already in place)
4. **Input Validation:** Sanitize keywords to prevent XSS
5. **Rate Limiting:** Limit preference updates (max 10/hour)

---

## 📚 Files to Create/Modify

### New Files (4)
- `src/frontend/src/services/preferencesService.js`
- `src/frontend/src/hooks/usePreferences.js`
- `src/frontend/src/components/preferences/KeywordManager.jsx`
- `src/frontend/src/components/preferences/KeywordManager.css`

### Modified Files (7)
- `src/backend/.env` (Firebase credentials)
- `src/backend/src/config/firebase.js` (Enable Admin SDK)
- `src/backend/src/services/preferencesService.js` (Update validation)
- `src/backend/src/services/emailScheduler.js` (Use preferences)
- `src/frontend/src/pages/Preferences.jsx` (Full integration)
- `src/frontend/src/pages/Preferences.css` (Keyword UI styles)
- `firestore.rules` (Update if needed)

### Test Files (8+)
- `tests/backend/unit/services/preferencesService.test.js`
- `tests/frontend/unit/services/preferencesService.test.js`
- `tests/frontend/unit/hooks/usePreferences.test.js`
- `tests/frontend/unit/components/KeywordManager.test.js`
- `tests/frontend/unit/pages/Preferences.test.js`
- `tests/backend/integration/userPreferences.test.js`
- `tests/frontend/e2e/preferences.spec.js`

---

## 🎯 Success Criteria

- ✅ Users can select/deselect categories
- ✅ Users can add/remove custom keywords
- ✅ Preferences persist in Firestore
- ✅ Email scheduler uses user preferences
- ✅ News filtered by categories and keywords
- ✅ All tests passing (60+ tests)
- ✅ No console errors
- ✅ Firebase security rules enforced
- ✅ Documentation complete

---

## 📅 Estimated Timeline

- **Checkpoint 1:** 2-3 hours (Backend setup)
- **Checkpoint 2:** 1-2 hours (Frontend service)
- **Checkpoint 3:** 2-3 hours (UI integration)
- **Checkpoint 4:** 2-3 hours (Keywords UI)
- **Checkpoint 5:** 3-4 hours (Email integration + testing)

**Total:** 10-15 hours of development

---

## 🚀 Let's Begin!

Ready to start with **Checkpoint 1: Backend Foundation & Data Model**?

**Next Steps:**
1. Configure Firebase Admin SDK credentials
2. Test backend API endpoints
3. Write unit tests
4. Commit and move to Checkpoint 2
