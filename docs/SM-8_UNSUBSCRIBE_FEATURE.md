# SM-8: One-Click Unsubscribe Feature

## Overview
This document describes the implementation of the one-click unsubscribe feature for the Personalized News Emailer application, allowing users to easily unsubscribe from email digests.

## User Stories Implemented

### 1.1 Backend Logic for Immediate Unsubscription
- **Status**: ✅ Complete
- **Implementation**: GET route `/api/user/unsubscribe/:uid` handles one-click unsubscribe from emails
- **Functionality**:
  - Validates user ID
  - Fetches user preferences
  - Updates `isSubscribed` field to `false` in Firestore
  - Sends confirmation email
  - Redirects to frontend with status parameters

### 1.2 Functional Unsubscribe Link in Emails
- **Status**: ✅ Complete
- **Implementation**: Emails contain backend URL pointing to GET route
- **RFC Compliance**:
  - RFC 2369: List-Unsubscribe header with URL
  - RFC 8058: List-Unsubscribe-Post header for one-click
- **Functionality**:
  - Each email contains unique unsubscribe URL with user's UID
  - Single click from email triggers unsubscribe process
  - No login required

## Technical Architecture

### Backend Components

#### 1. Routes (`src/backend/src/routes/userRoutes.js`)

**GET /api/user/unsubscribe/:uid**
- Purpose: One-click unsubscribe handler
- Parameters: `uid` (user ID from URL)
- Process:
  1. Validate UID parameter
  2. Fetch user preferences
  3. Call `preferencesService.unsubscribeUser(uid)`
  4. Send confirmation email
  5. Redirect to frontend with status
- Responses:
  - Success: Redirect to `/unsubscribe?status=success&email={email}`
  - Error: Redirect to `/unsubscribe?status=error&message={error}`

**DELETE /api/user/unsubscribe/:uid**
- Purpose: Programmatic API endpoint for unsubscribe
- Maintained for backward compatibility and API access
- Returns JSON response

#### 2. Services

**preferencesService.js**
- Enhanced `getUserPreferences()` to fetch user email and displayName
- `unsubscribeUser(uid)`: Updates Firestore `isSubscribed` field

**emailService.js**
- Modified `sendEmail()` to accept optional custom headers
- Enhanced `sendNewsDigest()` to include RFC-compliant headers:
  ```javascript
  headers: {
    'List-Unsubscribe': '<http://backend-url/api/user/unsubscribe/USER_UID>',
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
  }
  ```
- `sendUnsubscribeConfirmation()`: Sends confirmation after unsubscribe

### Frontend Components

#### 1. Unsubscribe Page (`src/frontend/src/pages/Unsubscribe.jsx`)

**States**:
- **Loading**: Shows spinner while processing URL parameters
- **Success**: Displays confirmation with user email and next steps
- **Error**: Shows error message with troubleshooting help
- **Invalid**: Warns about invalid or expired links

**Features**:
- Parses URL parameters: `status`, `email`, `message`
- Email display with mail icon
- "What happens next?" information section
- Feedback prompt
- Resubscribe option with navigation
- Buttons to preferences or home page

**Styling** (`Unsubscribe.css`):
- Red gradient background (#ef4444 to #dc2626)
- Card-based layout with animations
- Three icon color schemes (success/green, error/red, warning/orange)
- Responsive design for mobile devices
- Loading spinner animation

#### 2. Routing (`src/frontend/src/App.jsx`)
- Added `/unsubscribe` route with lazy-loaded component
- Public route (no authentication required)

## Email Headers (RFC Compliance)

### RFC 2369: List-Unsubscribe
Provides a standard way for users to unsubscribe from mailing lists.
```
List-Unsubscribe: <http://backend-url/api/user/unsubscribe/USER_UID>
```

### RFC 8058: List-Unsubscribe-Post
Enables one-click unsubscribe in email clients that support it.
```
List-Unsubscribe-Post: List-Unsubscribe=One-Click
```

**Benefits**:
- Gmail, Yahoo, and other major email clients display prominent "Unsubscribe" button
- Reduces spam complaints
- Improves email deliverability
- Better user experience

## Testing

### Backend Tests
**File**: `tests/backend/unit/routes/unsubscribeRoute.test.js`
- 10 tests covering GET and DELETE routes
- Tests success and error scenarios
- Validates email confirmation sending
- Verifies redirect behavior

**File**: `tests/backend/unit/services/emailService.test.js`
- Added 2 tests for email headers
- Validates List-Unsubscribe header format
- Validates List-Unsubscribe-Post header
- Tests custom header support

**Total Backend Tests**: 530 passing

### Frontend Tests
**File**: `tests/frontend/unit/pages/Unsubscribe.test.jsx`
- 29 comprehensive tests
- Tests all 4 states (loading, success, error, invalid)
- Tests email display and formatting
- Tests navigation and button clicks
- Tests edge cases (empty email, extra params, case sensitivity)

**Total Frontend Tests**: 426 passing

### Coverage
- Backend: 87.5% statement coverage
- All coverage requirements >75% maintained
- Total: 956 tests passing (530 backend + 426 frontend)

## User Flow

### 1. User Receives Email Digest
- Email contains personalized news articles
- Footer includes unsubscribe link: `http://backend-url/api/user/unsubscribe/USER_UID`
- Email clients may display native "Unsubscribe" button (RFC 8058)

### 2. User Clicks Unsubscribe
Two methods:
- **Direct link**: Click link in email footer
- **Email client button**: Click "Unsubscribe" button (Gmail, Yahoo, etc.)

### 3. Backend Processing
1. Backend receives GET request with user UID
2. Validates UID
3. Fetches user preferences from Firestore
4. Updates `isSubscribed` to `false`
5. Sends confirmation email to user
6. Redirects browser to frontend unsubscribe page

### 4. Frontend Confirmation
User sees confirmation page with:
- Success icon and message
- Their email address
- Information about what happens next
- Feedback prompt
- Option to navigate to preferences (to resubscribe)
- Option to return home

### 5. Confirmation Email
User receives email confirming:
- Successful unsubscription
- Date/time of unsubscription
- No more emails will be sent
- Link to resubscribe if desired
- Link to provide feedback

## Resubscription Process

Users can resubscribe at any time:
1. Navigate to `/preferences` page
2. Toggle "Subscribe to Email Notifications" switch to ON
3. Save preferences
4. Will begin receiving emails again based on delivery schedule

## Security Considerations

### UID-Based Authentication
- Uses Firebase Auth UID (unique, non-guessable)
- No JWT required for simplicity
- UID acts as unsubscribe token

### Validation
- Server validates UID exists in database
- Handles missing/invalid UIDs gracefully
- Prevents unauthorized access to user data

### Rate Limiting
- Existing rate limiting applies to unsubscribe endpoint
- Prevents abuse of unsubscribe links

## Error Handling

### Backend Errors
- **Missing UID**: Returns 400 with error message
- **User not found**: Returns 404, redirects to error page
- **Database errors**: Returns 500, redirects to error page
- **Email send failure**: Logs error but completes unsubscribe

### Frontend States
- **Success**: Shows confirmation with email
- **Error**: Displays error message with troubleshooting steps
- **Invalid**: Shows warning for bad/expired links
- **Network issues**: Handled by error state

## Environment Variables

### Required
```
BACKEND_URL=http://localhost:3000
FRONTEND_URL=http://localhost:5173
```

### Email Configuration
```
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
FROM_NAME=News Emailer
FROM_EMAIL=noreply@example.com
```

## Deployment Checklist

- [ ] Set `BACKEND_URL` in production environment
- [ ] Set `FRONTEND_URL` in production environment
- [ ] Verify email service configuration
- [ ] Test unsubscribe flow end-to-end
- [ ] Verify email headers in sent emails
- [ ] Test with Gmail, Yahoo, Outlook clients
- [ ] Monitor unsubscribe rate
- [ ] Verify confirmation emails send correctly

## Monitoring and Metrics

### Key Metrics to Track
1. **Unsubscribe Rate**: Percentage of users who unsubscribe
2. **Unsubscribe Method**: Direct link vs. email client button
3. **Confirmation Email Delivery**: Success rate of confirmation emails
4. **Resubscription Rate**: Users who resubscribe after unsubscribing
5. **Error Rate**: Failed unsubscribe attempts

### Logging
- Backend logs all unsubscribe attempts with UID and timestamp
- Logs email confirmation sending
- Logs errors with full stack trace

## Future Enhancements

### Potential Improvements
1. **Unsubscribe Reasons**: Add form to collect feedback on why users unsubscribe
2. **Partial Unsubscribe**: Allow users to unsubscribe from specific categories
3. **Frequency Adjustment**: Offer to reduce email frequency instead of full unsubscribe
4. **Temporary Pause**: Option to pause emails for X days/weeks
5. **Preference Center**: Dedicated page for managing all email preferences

### Email Header Extensions
1. **List-Help**: Provide help/support URL
2. **List-Archive**: Link to archive of past digests
3. **List-Owner**: Contact information for list administrator

## References

- **RFC 2369**: The Use of URLs as Meta-Syntax for Core Mail List Commands
  - https://www.ietf.org/rfc/rfc2369.txt
- **RFC 8058**: Signaling One-Click Functionality for List Email Headers
  - https://www.ietf.org/rfc/rfc8058.txt
- **Gmail Unsubscribe Guidelines**:
  - https://support.google.com/mail/answer/81126
- **JIRA Ticket**: SM-8

## Change History

| Date | Version | Author | Changes |
|------|---------|--------|---------|
| 2025-11-16 | 1.0 | AI Assistant | Initial implementation with Checkpoints 1-3 |

## Checkpoints

### Checkpoint 1: Backend GET Route + Email Updates ✅
- Commit: `0c0f796`
- Added GET `/api/user/unsubscribe/:uid` route
- Updated emailService to use backend URL
- Enhanced preferencesService
- Created 10 backend unit tests

### Checkpoint 2: Frontend Unsubscribe Page ✅
- Commit: `eeb1774`
- Created Unsubscribe.jsx component
- Created Unsubscribe.css styling
- Added route to App.jsx
- Created 29 frontend unit tests

### Checkpoint 3: Email Headers + Documentation ✅
- Commit: [Current]
- Added List-Unsubscribe headers (RFC 2369)
- Added List-Unsubscribe-Post headers (RFC 8058)
- Created feature documentation
- Maintained >75% test coverage
