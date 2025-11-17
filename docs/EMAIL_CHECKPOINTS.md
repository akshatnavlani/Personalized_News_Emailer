# Email Service Implementation - Checkpoint Tracker

## 📋 Overview
Implementing email delivery service for personalized news digests using 5-checkpoint methodology.

**Timeline:** ASAP completion  
**Email Provider:** Nodemailer + Gmail  
**Migration Path:** Can switch to SendGrid later if needed

---

## ✅ Checkpoint 1: User Preferences Backend (CURRENT)

**Goal:** Store and manage user email preferences in Firestore

### Tasks:
- [ ] Create Firestore schema for user preferences
- [ ] Create PreferencesService class
- [ ] Create userRoutes.js with API endpoints
- [ ] Add routes to server.js
- [ ] Write unit tests for PreferencesService
- [ ] Write integration tests for user routes
- [ ] Manual testing with Postman/curl

### Files to Create:
1. `src/backend/src/services/preferencesService.js`
2. `src/backend/src/routes/userRoutes.js`
3. `tests/backend/unit/services/preferencesService.test.js`
4. `tests/backend/integration/userRoutes.test.js`

### API Endpoints:
```
GET    /api/user/preferences/:uid      - Get user preferences
PUT    /api/user/preferences/:uid      - Save/update preferences
POST   /api/user/subscribe/:uid        - Subscribe to emails
DELETE /api/user/unsubscribe/:uid      - Unsubscribe from emails
```

### Success Criteria:
- ✅ Can save preferences to Firestore
- ✅ Can retrieve preferences from Firestore
- ✅ Can update existing preferences
- ✅ Can subscribe/unsubscribe users
- ✅ All tests passing (target: 15-20 tests)

---

## 🔄 Checkpoint 2: Email Service & Templates

**Goal:** Set up email sending infrastructure with HTML templates

### Tasks:
- [ ] Create EmailService class with Nodemailer
- [ ] Set up Gmail SMTP configuration
- [ ] Create HTML email templates (news digest, welcome, etc.)
- [ ] Implement template rendering with Handlebars
- [ ] Add email sending methods
- [ ] Write unit tests for EmailService
- [ ] Manual test email sending

### Files to Create:
1. `src/backend/src/services/emailService.js`
2. `src/backend/src/templates/newsDigest.hbs`
3. `src/backend/src/templates/welcome.hbs`
4. `src/backend/src/templates/unsubscribe.hbs`
5. `src/backend/src/templates/styles.css` (inline CSS)
6. `tests/backend/unit/services/emailService.test.js`

### Email Types:
1. **News Digest** - Daily/weekly news summary
2. **Welcome Email** - Sent on first subscription
3. **Unsubscribe Confirmation** - Sent when user unsubscribes

### Environment Variables:
```env
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-gmail-app-password
FROM_EMAIL=news@yourapp.com
FROM_NAME=News Emailer
FRONTEND_URL=http://localhost:5173
```

### Success Criteria:
- ✅ Can send test emails
- ✅ Emails are properly formatted (HTML + plain text)
- ✅ Templates render correctly with data
- ✅ Emails are mobile-responsive
- ✅ All tests passing (target: 10-15 tests)

---

## 🔄 Checkpoint 3: Content Aggregation

**Goal:** Fetch and filter news articles based on user preferences

### Tasks:
- [ ] Create NewsAggregatorService class
- [ ] Implement article fetching for multiple categories
- [ ] Add keyword filtering logic
- [ ] Add deduplication logic
- [ ] Add sorting and limiting
- [ ] Write unit tests for NewsAggregatorService
- [ ] Integration test with RSS service

### Files to Create:
1. `src/backend/src/services/newsAggregatorService.js`
2. `tests/backend/unit/services/newsAggregatorService.test.js`

### Features:
- Fetch articles from multiple categories
- Filter by user keywords
- Remove duplicates
- Sort by date (newest first)
- Limit to top N articles (e.g., 10)

### Success Criteria:
- ✅ Can fetch articles for user preferences
- ✅ Keyword filtering works correctly
- ✅ No duplicate articles in results
- ✅ Articles sorted by date
- ✅ All tests passing (target: 15-20 tests)

---

## 🔄 Checkpoint 4: Email Scheduler & Delivery

**Goal:** Automated email sending based on user schedules

### Tasks:
- [ ] Create EmailScheduler class
- [ ] Implement cron job for hourly checks
- [ ] Add timezone handling
- [ ] Implement frequency logic (daily/weekly)
- [ ] Add "last email sent" tracking
- [ ] Create manual trigger endpoint for testing
- [ ] Write unit tests for EmailScheduler
- [ ] End-to-end integration test

### Files to Create:
1. `src/backend/src/services/emailScheduler.js`
2. `src/backend/src/routes/adminRoutes.js` (for manual triggers)
3. `tests/backend/unit/services/emailScheduler.test.js`
4. `tests/backend/integration/emailFlow.test.js`

### Cron Schedule:
```javascript
'0 * * * *'  // Run every hour at :00 minutes
```

### Logic:
```
For each subscribed user:
  1. Check if delivery time matches current hour
  2. Check if enough time passed since last email (based on frequency)
  3. Fetch articles based on preferences
  4. Generate email HTML
  5. Send email
  6. Update lastEmailSent timestamp
```

### API Endpoints:
```
POST /api/admin/trigger-emails        - Manually trigger email job
POST /api/admin/test-email/:uid       - Send test email to specific user
```

### Success Criteria:
- ✅ Scheduler runs on time
- ✅ Emails sent at correct times
- ✅ Timezone handling works
- ✅ Daily/weekly frequency respected
- ✅ Can manually trigger for testing
- ✅ All tests passing (target: 20-25 tests)

---

## 🔄 Checkpoint 5: Frontend Integration & Testing

**Goal:** Connect Preferences page to backend, comprehensive testing

### Tasks:
- [ ] Connect Preferences page to API
- [ ] Add loading states and error handling
- [ ] Add "Test Email" button
- [ ] Add subscription status indicator
- [ ] Create E2E tests for preferences flow
- [ ] Create E2E tests for email functionality
- [ ] Performance testing
- [ ] Final bug fixes and polish

### Files to Update:
1. `src/frontend/src/pages/Preferences.jsx`
2. `src/frontend/src/services/userService.js` (new)
3. `tests/frontend/e2e/preferences.spec.js`
4. `tests/frontend/e2e/emailFlow.spec.js` (new)

### Frontend Features:
- Load existing preferences on mount
- Save preferences with loading state
- Show success/error messages
- "Test Email" button with loading state
- Show last email sent timestamp
- Show subscription status

### API Integration:
```javascript
// Load preferences
GET /api/user/preferences/:uid

// Save preferences
PUT /api/user/preferences/:uid
Body: { categories, frequency, deliveryTime, keywords, isSubscribed }

// Test email
POST /api/admin/test-email/:uid
```

### Success Criteria:
- ✅ Can load/save preferences
- ✅ Test email works
- ✅ All form validation works
- ✅ Error handling works
- ✅ Loading states work
- ✅ E2E tests passing (target: 15-20 tests)
- ✅ All unit tests passing
- ✅ Overall test coverage >95%

---

## 📊 Overall Progress Tracker

| Checkpoint | Status | Tests | Files | Completion |
|------------|--------|-------|-------|------------|
| 1. Preferences Backend | 🔄 In Progress | 0/20 | 0/4 | 0% |
| 2. Email Service | ⬜ Not Started | 0/15 | 0/6 | 0% |
| 3. Content Aggregation | ⬜ Not Started | 0/20 | 0/2 | 0% |
| 4. Email Scheduler | ⬜ Not Started | 0/25 | 0/4 | 0% |
| 5. Frontend & Testing | ⬜ Not Started | 0/20 | 0/4 | 0% |
| **TOTAL** | **0%** | **0/100** | **0/20** | **0%** |

---

## 🎯 Current Focus: Checkpoint 1

**Next Steps:**
1. Create PreferencesService
2. Create User API routes
3. Test with Firestore
4. Write tests

**ETA:** 2-3 hours for Checkpoint 1

---

## 📝 Notes

### Gmail Setup Instructions:
1. Create fresh Gmail account (or use existing)
2. Enable 2-Step Verification
3. Generate App Password:
   - Google Account → Security → 2-Step Verification → App Passwords
   - Select "Mail" and "Other (Custom name)"
   - Copy 16-character password
4. Add to `.env`:
   ```
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASSWORD=xxxx xxxx xxxx xxxx
   ```

### Firestore Collections:
```
/users
  /{uid}
    /preferences
      - categories: string[]
      - frequency: 'daily' | 'weekly'
      - deliveryTime: string (HH:MM)
      - keywords: string
      - isSubscribed: boolean
      - timezone: string
      - lastEmailSent: timestamp
      - createdAt: timestamp
      - updatedAt: timestamp
```

### Testing Strategy:
- **Unit Tests:** Test each service in isolation with mocks
- **Integration Tests:** Test API routes with actual Firestore (test environment)
- **E2E Tests:** Test full flow from frontend to email delivery
- **Manual Testing:** Use Postman/curl for quick validation

---

**Last Updated:** November 9, 2025  
**Status:** Starting Checkpoint 1 - Preferences Backend
