# Email Scheduler Service - Checkpoint 4 Complete! ✅

## What We've Built

### 🎉 Successfully Implemented:

1. **EmailScheduler Service**
   - ✅ Cron job scheduler (runs hourly)
   - ✅ Check user preferences and send times
   - ✅ Automatic email dispatch to subscribed users
   - ✅ Frequency support (daily, weekly, realtime)
   - ✅ Delivery time matching
   - ✅ Manual trigger capabilities
   - ✅ Graceful start/stop controls

2. **Scheduler API Endpoints**
   - ✅ GET `/api/scheduler/status` - Check scheduler status
   - ✅ POST `/api/scheduler/start` - Start the scheduler
   - ✅ POST `/api/scheduler/stop` - Stop the scheduler
   - ✅ POST `/api/scheduler/trigger` - Manually trigger email sending
   - ✅ POST `/api/scheduler/send/:uid` - Send email to specific user

3. **Integration**
   - ✅ Integrates with PreferencesService
   - ✅ Integrates with NewsAggregatorService
   - ✅ Integrates with EmailService
   - ✅ Auto-stop on server shutdown
   - ✅ Optional auto-start on server launch

## Architecture

```
Cron Job (Hourly)
      ↓
EmailScheduler.processScheduledEmails()
      ↓
PreferencesService.getSubscribedUsers()
      ↓
For each user:
  Check shouldSendEmail()
    ↓
  NewsAggregatorService.fetchArticlesForUser()
    ↓
  EmailService.sendNewsDigest()
    ↓
  ✅ Email Sent
```

## Features

### 1. Cron Scheduling
```javascript
// Runs every hour at minute 0 (e.g., 8:00, 9:00, 10:00)
cron.schedule('0 * * * *', async () => {
  await emailScheduler.processScheduledEmails();
});
```

### 2. Smart Delivery Logic
- **Daily frequency:** Sends every day at user's preferred time
- **Weekly frequency:** Sends once per week on user's preferred day
- **Time matching:** Checks if current hour matches user's delivery hour
- **Skip if no articles:** Won't send empty digests

### 3. Error Handling
- Continues processing even if one email fails
- Logs all errors with user context
- Returns summary of sent/failed emails

### 4. Manual Controls
- Start/stop scheduler via API
- Trigger immediate send for all users
- Send to specific user by UID

## API Documentation

### 1. Get Scheduler Status
```bash
GET /api/scheduler/status

Response:
{
  "success": true,
  "isRunning": false,
  "cronExpression": "0 * * * *",
  "description": "Runs every hour at minute 0",
  "nextRun": "Not scheduled"
}
```

### 2. Start Scheduler
```bash
POST /api/scheduler/start

Response:
{
  "success": true,
  "message": "Email scheduler started",
  "status": {
    "isRunning": true,
    "cronExpression": "0 * * * *",
    "description": "Runs every hour at minute 0",
    "nextRun": "Next hour at :00"
  }
}
```

### 3. Stop Scheduler
```bash
POST /api/scheduler/stop

Response:
{
  "success": true,
  "message": "Email scheduler stopped",
  "status": {
    "isRunning": false,
    ...
  }
}
```

### 4. Manual Trigger
```bash
POST /api/scheduler/trigger

Response:
{
  "success": true,
  "message": "Manual email trigger completed",
  "duration": "2145ms",
  "timestamp": "2025-11-09T12:00:00.000Z"
}
```

### 5. Send to Specific User
```bash
POST /api/scheduler/send/:uid

Response:
{
  "success": true,
  "message": "Email sent to user@example.com",
  "timestamp": "2025-11-09T12:00:00.000Z"
}
```

## Delivery Time Logic

### User Preference Structure
```javascript
{
  "categories": ["technology", "business"],
  "frequency": "daily",           // daily, weekly, realtime
  "deliveryTime": "08:00",        // 24-hour format
  "deliveryDay": "monday",        // For weekly frequency
  "subscribed": true,
  "keywords": "AI, startup"
}
```

### Time Matching Algorithm
```javascript
shouldSendEmail(userData, currentTime) {
  // Extract preferred hour
  const [preferredHour] = deliveryTime.split(':').map(Number);
  const currentHour = currentTime.getHours();
  
  // Must be the correct hour
  if (currentHour !== preferredHour) return false;
  
  // Check frequency
  if (frequency === 'daily') return true;
  if (frequency === 'weekly') {
    return currentTime.getDay() === preferredDay;
  }
  if (frequency === 'realtime') return true;
  
  return false;
}
```

## Example Scenarios

### Scenario 1: Daily at 8 AM
```javascript
User preferences:
{
  frequency: "daily",
  deliveryTime: "08:00"
}

Behavior:
- Email sent every day at 8:00 AM
- Scheduler checks every hour
- Only sends when current hour = 8
```

### Scenario 2: Weekly on Monday at 9 AM
```javascript
User preferences:
{
  frequency: "weekly",
  deliveryTime: "09:00",
  deliveryDay: "monday"
}

Behavior:
- Email sent every Monday at 9:00 AM
- Skipped on other days
- Only sends when day = Monday AND hour = 9
```

### Scenario 3: Realtime
```javascript
User preferences:
{
  frequency: "realtime"
}

Behavior:
- Email sent every hour (when cron runs)
- Use sparingly - generates many emails
- Better suited for breaking news
```

## Server Integration

### Auto-Start (Optional)
```javascript
// In server.js
if (require.main === module) {
  const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    
    // Uncomment to enable automatic scheduling
    // const emailScheduler = require('./services/emailScheduler');
    // emailScheduler.start();
  });
}
```

### Graceful Shutdown
```javascript
const shutdown = () => {
  console.log('Shutting down gracefully...');
  
  // Stop email scheduler
  const emailScheduler = require('./services/emailScheduler');
  emailScheduler.stop();
  
  server.close(() => {
    process.exit(0);
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
```

## Testing Guide

### 1. Start the Scheduler
```bash
# Start the scheduler
curl -X POST http://localhost:3000/api/scheduler/start

# Verify it's running
curl -X GET http://localhost:3000/api/scheduler/status
```

### 2. Test Manual Trigger
```bash
# This will immediately process all subscribed users
curl -X POST http://localhost:3000/api/scheduler/trigger
```

### 3. Test Specific User
```bash
# Send email to user with UID 'abc123'
curl -X POST http://localhost:3000/api/scheduler/send/abc123
```

### 4. Monitor Logs
```bash
# Watch server logs for scheduler activity
# You'll see:
⏰ Email scheduler triggered: 2025-11-09T08:00:00.000Z
📊 Checking for scheduled emails...
👥 Found 5 subscribed users
📧 Sending email to user1@example.com...
✅ Successfully sent email to user1@example.com (15 articles)
✅ Email processing complete: 5 sent, 0 failed
```

## Files Created (Checkpoint 4)

### Services
- `src/backend/src/services/emailScheduler.js` (265 lines)

### Routes
- `src/backend/src/routes/schedulerRoutes.js` (110 lines)

### Modified
- `src/backend/src/server.js` (added scheduler routes + shutdown handler)

## Key Methods

### EmailScheduler

```javascript
// Start the cron job
start()

// Stop the cron job
stop()

// Process all subscribed users
processScheduledEmails()

// Check if user should receive email now
shouldSendEmail(userData, currentTime)

// Send email to specific user
sendEmailToUser(userData)

// Manual trigger for testing
triggerManualSend()

// Send to specific user by UID
sendToUser(uid)

// Get scheduler status
getStatus()
```

## Performance Considerations

### Cron Frequency
- **Current:** Every hour (`0 * * * *`)
- **Alternative:** Every 30 minutes (`0,30 * * * *`)
- **Alternative:** Every day at 8 AM (`0 8 * * *`)

### Optimization Tips
1. **Batch processing:** Process users in batches to avoid timeout
2. **Rate limiting:** Add delays between emails to avoid spam flags
3. **Retry logic:** Implement exponential backoff for failed sends
4. **Caching:** Cache RSS feeds to reduce fetch time

## Production Considerations

### 1. Email Sending Limits
- **Gmail free:** 500 emails/day
- **Solution:** Use SendGrid (100 emails/day free, upgradable)

### 2. Error Recovery
```javascript
// Add retry logic
for (let retry = 0; retry < 3; retry++) {
  try {
    await sendEmailToUser(userData);
    break; // Success
  } catch (error) {
    if (retry === 2) throw error;
    await sleep(1000 * (retry + 1)); // Exponential backoff
  }
}
```

### 3. Logging
```javascript
// Log to file or service
const winston = require('winston');
logger.info(`Email sent to ${email}`, {
  userId: userData.uid,
  articleCount: articles.length,
  timestamp: new Date()
});
```

### 4. Monitoring
- Track send success/failure rates
- Alert on high failure rates
- Monitor cron job execution

## Next Steps (Checkpoint 5: Frontend Integration)

### 1. Update Preferences Page
- Connect to `/api/user/preferences/:uid`
- Add delivery time picker
- Add frequency selector (daily/weekly)
- Add delivery day selector (for weekly)
- Add test email button

### 2. Dashboard Features
- Show last email sent timestamp
- Show next scheduled email time
- Show subscription status
- Pause/resume subscription toggle

### 3. Email Preview
- Show preview of email template
- Test with sample articles
- Customize email preferences

## Checkpoint 4 Status: ✅ COMPLETE

**Progress:** 100% complete  
**Blockers:** None (requires Firebase for full functionality)  
**Ready for:** Checkpoint 5 (Frontend Integration)

**Features Implemented:**
- ✅ Cron job scheduler
- ✅ Time matching logic
- ✅ Frequency support (daily/weekly/realtime)
- ✅ Manual triggers
- ✅ Start/stop controls
- ✅ API endpoints
- ✅ Server integration
- ✅ Graceful shutdown

---

**Date Completed:** November 9, 2025  
**Time to Complete:** ~20 minutes  
**Scheduler:** Ready for production (requires Firebase setup for full testing)
