# Email Service Implementation Plan

## 📋 Overview

Implement email delivery service for personalized news digests based on user preferences.

**Core Flow:**
```
User sets preferences → Scheduled job runs → Fetch RSS articles → Filter by preferences → Generate HTML email → Send via email service
```

---

## 🎯 Phase 1: User Preferences API (Backend)

### 1.1 Firestore Schema Design

**Collection:** `users/{uid}/preferences`

```javascript
{
  categories: ['latest-news', 'india-news', 'cricket'],  // Array of selected categories
  frequency: 'daily',                                     // 'daily' | 'weekly'
  deliveryTime: '08:00',                                  // HH:MM format
  keywords: 'technology, AI, startup',                    // Comma-separated string
  isSubscribed: true,                                     // Boolean for active subscription
  timezone: 'Asia/Kolkata',                              // User timezone
  lastEmailSent: timestamp,                              // Last email delivery time
  createdAt: timestamp,
  updatedAt: timestamp
}
```

**Collection:** `users/{uid}/profile`
```javascript
{
  email: 'user@example.com',
  displayName: 'John Doe',
  emailVerified: true,
  createdAt: timestamp
}
```

### 1.2 API Endpoints

**File:** `src/backend/src/routes/userRoutes.js`

```javascript
// Get user preferences
GET /api/user/preferences/:uid

// Create/Update user preferences
PUT /api/user/preferences/:uid

// Subscribe to email service
POST /api/user/subscribe/:uid

// Unsubscribe from email service
DELETE /api/user/unsubscribe/:uid
```

### 1.3 Preferences Service

**File:** `src/backend/src/services/preferencesService.js`

```javascript
class PreferencesService {
  async getUserPreferences(uid)
  async saveUserPreferences(uid, preferences)
  async updateUserPreferences(uid, updates)
  async subscribeUser(uid)
  async unsubscribeUser(uid)
  async getSubscribedUsers()  // For email scheduler
}
```

---

## 🎯 Phase 2: Email Service Integration

### 2.1 Choose Email Provider

**Options:**
1. ✅ **Nodemailer** (Recommended for development/testing)
   - Free
   - Works with Gmail/SMTP
   - Easy setup
   - Good for prototyping

2. **SendGrid** (Production-ready)
   - Free tier: 100 emails/day
   - Professional templates
   - Analytics & tracking
   - Better deliverability

3. **AWS SES** (Scalable)
   - Cheap ($.10 per 1000 emails)
   - High volume support
   - Requires AWS account

**Recommendation:** Start with **Nodemailer + Gmail** for MVP, migrate to SendGrid for production.

### 2.2 Email Service Implementation

**File:** `src/backend/src/services/emailService.js`

```javascript
class EmailService {
  constructor() {
    // Initialize Nodemailer/SendGrid
  }
  
  async sendNewsDigest(user, articles, preferences)
  async sendWelcomeEmail(user)
  async sendSubscriptionConfirmation(user)
  async sendUnsubscribeConfirmation(user)
  
  // Template rendering
  generateNewsDigestHTML(articles, preferences)
  generateWelcomeHTML(user)
}
```

### 2.3 Email Templates

**Files:**
- `src/backend/src/templates/newsDigest.html`
- `src/backend/src/templates/welcome.html`
- `src/backend/src/templates/styles.css` (inline CSS)

**Template Variables:**
```javascript
{
  userName: 'John Doe',
  articles: [...],
  categories: [...],
  deliveryDate: '2025-11-09',
  unsubscribeLink: 'https://...',
  preferencesLink: 'https://...'
}
```

---

## 🎯 Phase 3: Content Aggregation

### 3.1 News Fetching Logic

**File:** `src/backend/src/services/newsAggregatorService.js`

```javascript
class NewsAggregatorService {
  constructor(rssService) {
    this.rssService = rssService;
  }
  
  // Fetch articles for user preferences
  async fetchArticlesForUser(preferences) {
    const { categories, keywords } = preferences;
    
    // Fetch RSS articles for selected categories
    const articlesPromises = categories.map(cat => 
      this.rssService.fetchArticlesByCategory(cat)
    );
    
    const allArticles = await Promise.all(articlesPromises);
    const mergedArticles = this.mergeAndDeduplicate(allArticles);
    
    // Filter by keywords if provided
    const filteredArticles = this.filterByKeywords(mergedArticles, keywords);
    
    // Sort by date (newest first) and limit
    return this.sortAndLimit(filteredArticles, 10);
  }
  
  filterByKeywords(articles, keywords)
  mergeAndDeduplicate(articlesArrays)
  sortAndLimit(articles, limit)
}
```

---

## 🎯 Phase 4: Email Scheduler

### 4.1 Scheduler Implementation

**File:** `src/backend/src/services/emailScheduler.js`

```javascript
const cron = require('node-cron');

class EmailScheduler {
  constructor(preferencesService, newsAggregatorService, emailService) {
    this.preferencesService = preferencesService;
    this.newsAggregator = newsAggregatorService;
    this.emailService = emailService;
  }
  
  start() {
    // Run every hour to check for scheduled deliveries
    cron.schedule('0 * * * *', async () => {
      await this.processScheduledEmails();
    });
  }
  
  async processScheduledEmails() {
    const users = await this.preferencesService.getSubscribedUsers();
    const currentTime = new Date();
    
    for (const user of users) {
      if (this.shouldSendEmail(user, currentTime)) {
        await this.sendEmailToUser(user);
      }
    }
  }
  
  shouldSendEmail(user, currentTime) {
    // Check frequency (daily/weekly)
    // Check delivery time matches current hour
    // Check last email sent timestamp
  }
  
  async sendEmailToUser(user) {
    const articles = await this.newsAggregator.fetchArticlesForUser(user.preferences);
    await this.emailService.sendNewsDigest(user, articles, user.preferences);
    await this.preferencesService.updateLastEmailSent(user.uid);
  }
}
```

### 4.2 Cron Schedule

```javascript
// Hourly check for scheduled emails
'0 * * * *'  // Every hour at :00

// Or specific times:
'0 8 * * *'   // Daily at 8:00 AM
'0 8 * * 1'   // Weekly on Monday at 8:00 AM
```

---

## 🎯 Phase 5: Frontend Integration

### 5.1 Update Preferences Page

**File:** `src/frontend/src/pages/Preferences.jsx`

**Add API calls:**
```javascript
// Load preferences from backend
useEffect(() => {
  const loadPreferences = async () => {
    const response = await fetch(`/api/user/preferences/${currentUser.uid}`);
    const data = await response.json();
    setPreferences(data);
  };
  loadPreferences();
}, [currentUser]);

// Save preferences
const handleSave = async () => {
  await fetch(`/api/user/preferences/${currentUser.uid}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(preferences)
  });
};
```

### 5.2 Add "Test Email" Feature

Button to trigger immediate test email:

```javascript
const handleTestEmail = async () => {
  await fetch(`/api/user/test-email/${currentUser.uid}`, {
    method: 'POST'
  });
  showToast('Test email sent! Check your inbox.');
};
```

---

## 🎯 Phase 6: Testing

### 6.1 Unit Tests

**Files:**
- `tests/backend/unit/services/preferencesService.test.js`
- `tests/backend/unit/services/emailService.test.js`
- `tests/backend/unit/services/newsAggregatorService.test.js`
- `tests/backend/unit/services/emailScheduler.test.js`

### 6.2 Integration Tests

**Files:**
- `tests/backend/integration/userRoutes.test.js`
- `tests/backend/integration/emailFlow.test.js`

### 6.3 E2E Tests

**Files:**
- `tests/frontend/e2e/preferences.spec.js` (update existing)
- Test save/load preferences
- Test subscription toggle
- Test email functionality (mock)

---

## 📦 Dependencies to Install

### Backend
```bash
cd src/backend
npm install nodemailer        # Email sending
npm install handlebars        # Email templates (optional)
npm install date-fns          # Date manipulation
npm install date-fns-tz       # Timezone support
```

### Alternative (SendGrid)
```bash
npm install @sendgrid/mail
```

---

## 🔧 Environment Variables

**Add to `.env` files:**

### Backend `.env`
```env
# Email Service (Nodemailer + Gmail)
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password

# Or SendGrid
SENDGRID_API_KEY=your-sendgrid-key

# Email Settings
FROM_EMAIL=news@yourapp.com
FROM_NAME=News Emailer

# App URLs
FRONTEND_URL=http://localhost:5173
UNSUBSCRIBE_URL=http://localhost:5173/unsubscribe
```

---

## 📊 Implementation Order

### Week 1: Backend Foundation
1. ✅ **Day 1-2:** Preferences API endpoints
2. ✅ **Day 3-4:** Preferences Service + Firestore integration
3. ✅ **Day 5:** Email Service setup (Nodemailer)

### Week 2: Content & Templates
4. ✅ **Day 1-2:** News Aggregator Service
5. ✅ **Day 3-4:** Email templates (HTML/CSS)
6. ✅ **Day 5:** Email Scheduler implementation

### Week 3: Frontend & Testing
7. ✅ **Day 1-2:** Connect Preferences page to API
8. ✅ **Day 3-4:** Testing (unit + integration)
9. ✅ **Day 5:** E2E tests + bug fixes

---

## 🎨 Email Template Design (Preview)

```
┌──────────────────────────────────────────┐
│  📧 Your Daily News Digest               │
│  November 9, 2025                        │
├──────────────────────────────────────────┤
│  Hi John! 👋                             │
│                                          │
│  Here are today's top stories based on  │
│  your interests:                         │
│                                          │
│  📰 Latest News (3 articles)            │
│  🏏 Cricket (2 articles)                │
│  💼 Business (2 articles)               │
├──────────────────────────────────────────┤
│  [Article 1 Title]                       │
│  Brief description...                    │
│  [Read More →]                           │
│                                          │
│  [Article 2 Title]                       │
│  Brief description...                    │
│  [Read More →]                           │
├──────────────────────────────────────────┤
│  ⚙️ Manage Preferences                  │
│  🚫 Unsubscribe                         │
└──────────────────────────────────────────┘
```

---

## 🚀 Quick Start Guide

### Step 1: Set up Gmail App Password
1. Go to Google Account → Security
2. Enable 2-Step Verification
3. Create App Password for "Mail"
4. Copy password to `.env`

### Step 2: Install Dependencies
```bash
cd src/backend
npm install nodemailer date-fns date-fns-tz
```

### Step 3: Create Services
1. Create `preferencesService.js`
2. Create `emailService.js`
3. Create `newsAggregatorService.js`
4. Create `emailScheduler.js`

### Step 4: Create API Routes
1. Create `userRoutes.js`
2. Update `server.js` to include routes

### Step 5: Create Email Templates
1. Create `templates/newsDigest.html`
2. Create template rendering logic

### Step 6: Test Manually
```bash
# Start backend
cd src/backend
npm run dev

# Test preference save
curl -X PUT http://localhost:3000/api/user/preferences/test-uid \
  -H "Content-Type: application/json" \
  -d '{"categories":["latest-news"],"frequency":"daily"}'

# Test email send
curl -X POST http://localhost:3000/api/user/test-email/test-uid
```

---

## 📋 Success Criteria

- ✅ Users can save/load preferences
- ✅ Users can subscribe/unsubscribe
- ✅ Emails sent at scheduled times
- ✅ Emails contain personalized content
- ✅ Emails are mobile-responsive
- ✅ Unsubscribe link works
- ✅ All tests passing (unit + integration + E2E)

---

## 🔮 Future Enhancements

1. **Email Analytics** - Track opens, clicks
2. **A/B Testing** - Test different templates
3. **Push Notifications** - Alternative to email
4. **SMS Alerts** - Critical news via SMS
5. **AI Summarization** - Summarize long articles
6. **Sentiment Analysis** - Filter by positive/negative news
7. **Read Later** - Save articles for later reading

---

**Ready to start?** Let's begin with Phase 1: User Preferences API! 🚀
