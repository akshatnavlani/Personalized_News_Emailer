# SM-8 Deployment Guide: One-Click Unsubscribe Feature

## Overview
This guide provides step-by-step instructions for deploying the one-click unsubscribe feature to production.

## Prerequisites

### Environment Setup
- Node.js 18+ installed
- Firebase project configured
- Email service (Gmail) with app password
- Production backend and frontend URLs

### Required Access
- Access to production environment variables
- Ability to deploy backend and frontend
- Access to Firebase console
- Email service credentials

## Pre-Deployment Testing

### 1. Local Testing
```bash
# Backend tests
cd src/backend
npm test

# Expected: 530 tests passing
# Verify emailService tests pass (13 tests including header tests)
# Verify unsubscribeRoute tests pass (10 tests)

# Frontend tests  
cd src/frontend
npm test

# Expected: 426 tests passing
# Verify Unsubscribe page tests pass (29 tests)
```

### 2. Integration Testing
```bash
# Start backend
cd src/backend
npm run dev

# Start frontend (separate terminal)
cd src/frontend
npm run dev

# Test flow:
# 1. Create test user and subscribe
# 2. Trigger email digest send
# 3. Check email for unsubscribe link
# 4. Click unsubscribe link
# 5. Verify redirect to frontend
# 6. Check Firestore for isSubscribed=false
# 7. Verify confirmation email received
```

### 3. Email Header Testing
Use email header inspection tools to verify:
- List-Unsubscribe header present
- List-Unsubscribe-Post header present
- Headers formatted correctly

**Gmail Testing**:
1. Send test email to Gmail account
2. Open email
3. Check for "Unsubscribe" link at top of email
4. Verify clicking "Unsubscribe" triggers backend endpoint

## Environment Variables

### Backend (.env)
```bash
# Server Configuration
PORT=3000
NODE_ENV=production

# URLs (CRITICAL - UPDATE FOR PRODUCTION)
BACKEND_URL=https://api.your-domain.com
FRONTEND_URL=https://your-domain.com

# Firebase Configuration
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY=your-private-key
FIREBASE_CLIENT_EMAIL=your-client-email

# Email Configuration
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password-here
FROM_NAME=News Emailer
FROM_EMAIL=noreply@your-domain.com

# Security
ALLOWED_ORIGINS=https://your-domain.com
```

### Frontend (.env)
```bash
VITE_API_URL=https://api.your-domain.com
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-domain.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
```

## Deployment Steps

### Phase 1: Backend Deployment

#### Step 1: Merge Feature Branch
```bash
# Ensure all changes committed
git status

# Merge to develop
git checkout develop
git merge feature/SM-8-unsubscribe-links

# Push to remote
git push origin develop
```

#### Step 2: Deploy Backend
```bash
cd src/backend

# Install dependencies
npm ci --production

# Run tests one final time
npm test

# Build (if applicable)
npm run build

# Deploy to production server
# (Method depends on hosting platform)
```

#### Step 3: Verify Backend Deployment
```bash
# Test unsubscribe endpoint
curl -I https://api.your-domain.com/api/user/unsubscribe/test-uid

# Expected: 302 redirect or 404 (if test-uid doesn't exist)

# Check health endpoint
curl https://api.your-domain.com/health

# Expected: 200 OK
```

### Phase 2: Frontend Deployment

#### Step 1: Build Frontend
```bash
cd src/frontend

# Install dependencies
npm ci

# Build for production
npm run build

# Output in dist/ folder
```

#### Step 2: Deploy Frontend
```bash
# Deploy dist/ folder to hosting platform
# (Netlify, Vercel, Firebase Hosting, etc.)

# Example for Netlify
netlify deploy --prod --dir=dist

# Example for Firebase Hosting
firebase deploy --only hosting
```

#### Step 3: Verify Frontend Deployment
```bash
# Test unsubscribe page
curl https://your-domain.com/unsubscribe

# Expected: 200 OK with HTML

# Test with status parameter
curl https://your-domain.com/unsubscribe?status=invalid

# Expected: 200 OK with invalid link message
```

### Phase 3: Integration Verification

#### Step 1: End-to-End Test
1. **Create test user** in production Firebase
2. **Subscribe to emails** via preferences page
3. **Trigger email digest** (manually or wait for scheduled job)
4. **Check email received** with unsubscribe link
5. **Click unsubscribe link** in email
6. **Verify redirect** to frontend confirmation page
7. **Check Firestore**: User's `isSubscribed` should be `false`
8. **Verify confirmation email** received

#### Step 2: Email Client Testing
Test with multiple email clients:
- [ ] Gmail Web
- [ ] Gmail Mobile App
- [ ] Yahoo Mail
- [ ] Outlook.com
- [ ] Apple Mail

For each:
- Verify "Unsubscribe" button appears
- Click button and verify flow
- Check email headers (View Original/Show Original)

#### Step 3: Error Scenarios
Test error handling:
- [ ] Invalid UID in URL
- [ ] User not found
- [ ] Network timeout simulation
- [ ] Database connection failure

## Post-Deployment Monitoring

### Metrics to Track

#### 1. Unsubscribe Rate
```javascript
// Query Firestore for analytics
const totalUsers = await db.collection('users').count();
const unsubscribed = await db.collection('users')
  .where('preferences.isSubscribed', '==', false)
  .count();
  
const rate = (unsubscribed / totalUsers) * 100;
console.log(`Unsubscribe rate: ${rate.toFixed(2)}%`);
```

#### 2. Error Rate
Monitor backend logs for:
- Failed unsubscribe attempts
- Email sending failures
- Invalid UIDs

#### 3. Confirmation Email Delivery
Track confirmation email send success rate:
```javascript
// In emailService.js, log results
console.log('Confirmation email sent:', result.messageId);
```

### Logging Setup

#### Backend Logging
Ensure proper logging in production:
```javascript
// src/backend/src/routes/userRoutes.js
console.log(`Unsubscribe attempt: uid=${uid}, timestamp=${new Date().toISOString()}`);
console.log(`Unsubscribe success: uid=${uid}, email=${userPreferences.email}`);
console.error(`Unsubscribe error: uid=${uid}, error=${error.message}`);
```

#### Frontend Analytics
Add analytics tracking (optional):
```javascript
// In Unsubscribe.jsx
useEffect(() => {
  if (status === 'success') {
    analytics.track('Unsubscribe Success', { email });
  } else if (status === 'error') {
    analytics.track('Unsubscribe Error', { message: errorMessage });
  }
}, [status]);
```

## Rollback Plan

### If Issues Occur

#### Backend Rollback
```bash
# Revert to previous version
git revert <commit-hash>
git push origin develop

# Redeploy backend
cd src/backend
npm ci --production
# Deploy to production
```

#### Frontend Rollback
```bash
# Revert frontend changes
git revert <commit-hash>
git push origin develop

# Rebuild and redeploy
cd src/frontend
npm ci
npm run build
# Deploy dist/
```

#### Emergency Disable
If immediate disable needed:

**Option 1: Remove Route**
```javascript
// Temporarily comment out route in userRoutes.js
// router.get('/unsubscribe/:uid', ...);
```

**Option 2: Return Error Response**
```javascript
router.get('/unsubscribe/:uid', (req, res) => {
  return res.redirect(`${FRONTEND_URL}/unsubscribe?status=error&message=Feature temporarily disabled`);
});
```

## Common Issues and Solutions

### Issue 1: Unsubscribe Link Not Working
**Symptoms**: 404 error when clicking link

**Solutions**:
- Verify `BACKEND_URL` environment variable is correct
- Check backend server is running
- Verify route is registered in Express app
- Check for CORS issues in browser console

### Issue 2: Email Headers Not Appearing
**Symptoms**: No "Unsubscribe" button in Gmail

**Solutions**:
- Verify headers are being sent (check email source)
- Ensure header format is correct (RFC compliance)
- Check email service configuration
- Gmail may take time to recognize pattern (send multiple emails)

### Issue 3: Confirmation Email Not Sending
**Symptoms**: Unsubscribe works but no confirmation email

**Solutions**:
- Check email service credentials
- Verify `EMAIL_USER` and `EMAIL_PASSWORD` are set
- Check email service rate limits
- Review email sending logs for errors

### Issue 4: Frontend Page Not Loading
**Symptoms**: Blank page or 404 at /unsubscribe

**Solutions**:
- Verify frontend build includes Unsubscribe.jsx
- Check route is configured in App.jsx
- Verify URL parameters are being passed correctly
- Check browser console for JavaScript errors

### Issue 5: Firestore Not Updating
**Symptoms**: User still receives emails after unsubscribe

**Solutions**:
- Verify Firebase credentials are correct
- Check Firestore rules allow write to preferences
- Verify `isSubscribed` field path is correct
- Check preferencesService implementation

## Performance Optimization

### Caching
Consider caching compiled email templates:
```javascript
// Already implemented in emailService
this.templatesCache.set(templateName, compiledTemplate);
```

### Database Indexing
Ensure Firestore has index on:
- `preferences.isSubscribed`
- `uid` field

### Email Sending
Use email queue for high volume:
```javascript
// Future enhancement
const emailQueue = new Queue('email', connection);
emailQueue.add('unsubscribe-confirmation', { uid, email });
```

## Security Considerations

### UID Protection
- UIDs are Firebase Auth generated (secure)
- No additional token needed
- Cannot be easily guessed

### Rate Limiting
Existing rate limiting applies to unsubscribe endpoint:
```javascript
// In server.js or middleware
const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
```

### HTTPS
Ensure all URLs use HTTPS in production:
```bash
BACKEND_URL=https://api.your-domain.com  # NOT http://
FRONTEND_URL=https://your-domain.com      # NOT http://
```

## Compliance and Legal

### GDPR Compliance
- Users can unsubscribe instantly (right to erasure)
- No login required to unsubscribe
- Confirmation email sent

### CAN-SPAM Act Compliance
- Unsubscribe link in every email
- Processes unsubscribe within 10 business days (immediate in our case)
- No fee or information required to unsubscribe

### Email Service Provider Requirements
- RFC 2369 and RFC 8058 compliance
- Improves deliverability
- Reduces spam complaints

## Success Criteria

### Deployment Successful If:
- [ ] All 956 tests passing (530 backend + 426 frontend)
- [ ] Backend deployed and accessible
- [ ] Frontend deployed and accessible
- [ ] Unsubscribe link works end-to-end
- [ ] Email headers present in sent emails
- [ ] Confirmation emails send successfully
- [ ] Firestore updates correctly
- [ ] No errors in production logs
- [ ] Gmail shows "Unsubscribe" button

## Support and Maintenance

### Documentation
- Feature documentation: `docs/SM-8_UNSUBSCRIBE_FEATURE.md`
- API documentation: `docs/API_SECURITY_CHECKPOINT_3.md`
- User documentation: Update help/FAQ

### Contact
- Development Team: [team-email]
- JIRA Ticket: SM-8
- Repository: feature/SM-8-unsubscribe-links

## Post-Deployment Tasks

### Week 1
- [ ] Monitor unsubscribe rate daily
- [ ] Check error logs for issues
- [ ] Verify confirmation emails sending
- [ ] Test with different email clients

### Week 2
- [ ] Review analytics and metrics
- [ ] Gather user feedback
- [ ] Optimize if needed
- [ ] Document any issues found

### Month 1
- [ ] Analyze unsubscribe patterns
- [ ] Consider enhancements (feedback form, etc.)
- [ ] Update documentation with learnings
- [ ] Plan next iteration if needed

## Changelog

| Date | Version | Changes | Deployed By |
|------|---------|---------|-------------|
| 2025-11-16 | 1.0.0 | Initial deployment of SM-8 feature | [Name] |

---

**Next Steps**: After successful deployment, update this document with actual deployment date, any issues encountered, and lessons learned.
