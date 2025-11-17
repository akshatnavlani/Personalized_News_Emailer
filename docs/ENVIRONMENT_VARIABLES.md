# Environment Variables Guide

## Overview
This guide documents all environment variables used in the Personalized News Emailer application and provides security best practices for managing secrets.

## Quick Start

### 1. Copy Example Files
```bash
# Backend
cp src/backend/.env.example src/backend/.env

# Frontend
cp src/frontend/.env.example src/frontend/.env
```

### 2. Fill in Required Values
See sections below for each variable's purpose and format.

### 3. Validation
Environment variables are automatically validated on startup:
- **Backend:** Validates in `src/backend/src/server.js`
- **Frontend:** Validates in `src/frontend/src/main.jsx`

---

## Backend Environment Variables

### Server Configuration

#### `PORT`
- **Type:** Number
- **Default:** `3000`
- **Required:** No
- **Description:** HTTP server port
- **Valid Range:** 1-65535
- **Example:** `PORT=3000`

#### `NODE_ENV`
- **Type:** String
- **Default:** `development`
- **Required:** No
- **Valid Values:** `development`, `production`, `test`
- **Description:** Application environment
- **Example:** `NODE_ENV=production`

### HTTPS Configuration

#### `USE_HTTPS`
- **Type:** Boolean
- **Default:** `false`
- **Required:** No
- **Description:** Enable HTTPS for backend server
- **Valid Values:** `true`, `false`
- **Example:** `USE_HTTPS=true`
- **Note:** Requires certificates in `certs/` directory

#### `HTTPS_PORT`
- **Type:** Number
- **Default:** `3443`
- **Required:** No
- **Description:** HTTPS server port
- **Valid Range:** 1-65535
- **Example:** `HTTPS_PORT=3443`

### Firebase Admin SDK

#### `FIREBASE_PROJECT_ID`
- **Type:** String
- **Required:** No (Optional for RSS-only mode)
- **Description:** Firebase project identifier
- **Example:** `FIREBASE_PROJECT_ID=my-project-id`
- **Where to Find:** Firebase Console → Project Settings → General

#### `FIREBASE_PRIVATE_KEY`
- **Type:** String (PEM format)
- **Required:** No (Optional for RSS-only mode)
- **Sensitive:** ⚠️ **YES - DO NOT COMMIT**
- **Description:** Firebase Admin SDK private key
- **Format:** Must include `-----BEGIN PRIVATE KEY-----` header
- **Example:** `FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"`
- **Where to Find:** Firebase Console → Project Settings → Service Accounts → Generate new private key

#### `FIREBASE_CLIENT_EMAIL`
- **Type:** String (Email format)
- **Required:** No (Optional for RSS-only mode)
- **Description:** Firebase service account email
- **Format:** Must be valid email address
- **Example:** `FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@my-project.iam.gserviceaccount.com`
- **Where to Find:** Same JSON file as private key

**Note:** All three Firebase variables are required together for database features. If any are missing, the app runs in RSS-only mode.

### Email Service

#### `EMAIL_SERVICE`
- **Type:** String
- **Default:** `gmail`
- **Required:** No
- **Valid Values:** `gmail`, `smtp`
- **Description:** Email service provider
- **Example:** `EMAIL_SERVICE=gmail`

#### `EMAIL_USER`
- **Type:** String (Email format)
- **Required:** No (Required for email features)
- **Sensitive:** ⚠️ **Consider sensitive**
- **Description:** Email account username
- **Format:** Must be valid email address
- **Example:** `EMAIL_USER=your-email@gmail.com`

#### `EMAIL_PASSWORD`
- **Type:** String
- **Required:** No (Required for email features)
- **Sensitive:** ⚠️ **YES - DO NOT COMMIT**
- **Description:** Email account password or app password
- **Minimum Length:** 8 characters
- **Example:** `EMAIL_PASSWORD=your-16-char-app-password`
- **For Gmail:** Use [App Password](https://myaccount.google.com/apppasswords), not your regular password

#### `FROM_EMAIL`
- **Type:** String (Email format)
- **Required:** No
- **Description:** Sender email address for outgoing emails
- **Example:** `FROM_EMAIL=noreply@yourdomain.com`

#### `FROM_NAME`
- **Type:** String
- **Required:** No
- **Description:** Sender name for outgoing emails
- **Example:** `FROM_NAME=Personalized News Emailer`

### Frontend & CORS

#### `FRONTEND_URL`
- **Type:** String (URL format)
- **Default:** `http://localhost:5173`
- **Required:** No
- **Description:** Frontend application URL (for email links)
- **Format:** Must start with `http://` or `https://`
- **Example:** `FRONTEND_URL=https://yourdomain.com`

#### `ALLOWED_ORIGINS`
- **Type:** String (Comma-separated URLs)
- **Default:** `http://localhost:5173,https://localhost:5173`
- **Required:** No
- **Description:** CORS allowed origins
- **Format:** Comma-separated list of URLs
- **Example:** `ALLOWED_ORIGINS=http://localhost:5173,https://localhost:5173,https://yourdomain.com`

### API Security (Future)

#### `RATE_LIMIT_WINDOW_MS`
- **Type:** Number
- **Default:** `900000` (15 minutes)
- **Description:** Rate limiting window in milliseconds
- **Example:** `RATE_LIMIT_WINDOW_MS=900000`

#### `RATE_LIMIT_MAX_REQUESTS`
- **Type:** Number
- **Default:** `100`
- **Description:** Maximum requests per window
- **Example:** `RATE_LIMIT_MAX_REQUESTS=100`

---

## Frontend Environment Variables

**Important:** All frontend variables must be prefixed with `VITE_` to be accessible.

### HTTPS Configuration

#### `VITE_USE_HTTPS`
- **Type:** Boolean
- **Default:** `false`
- **Required:** No
- **Description:** Enable HTTPS for Vite dev server
- **Valid Values:** `true`, `false`
- **Example:** `VITE_USE_HTTPS=true`

### Firebase Configuration

#### `VITE_FIREBASE_API_KEY`
- **Type:** String
- **Required:** ✅ **YES**
- **Sensitive:** ⚠️ **YES** (but can be public in client code)
- **Description:** Firebase web API key
- **Example:** `VITE_FIREBASE_API_KEY=AIzaSyBxxxxxxxxxxxxxxxxxxxxx`
- **Where to Find:** Firebase Console → Project Settings → General → Web API Key

#### `VITE_FIREBASE_AUTH_DOMAIN`
- **Type:** String
- **Required:** ✅ **YES**
- **Format:** Must include `.firebaseapp.com`
- **Description:** Firebase authentication domain
- **Example:** `VITE_FIREBASE_AUTH_DOMAIN=my-project.firebaseapp.com`

#### `VITE_FIREBASE_PROJECT_ID`
- **Type:** String
- **Required:** ✅ **YES**
- **Description:** Firebase project identifier
- **Example:** `VITE_FIREBASE_PROJECT_ID=my-project-id`

#### `VITE_FIREBASE_STORAGE_BUCKET`
- **Type:** String
- **Required:** ✅ **YES**
- **Format:** Must include `.appspot.com` or `.firebasestorage.app`
- **Description:** Firebase storage bucket
- **Example:** `VITE_FIREBASE_STORAGE_BUCKET=my-project.appspot.com`

#### `VITE_FIREBASE_MESSAGING_SENDER_ID`
- **Type:** String
- **Required:** ✅ **YES**
- **Format:** Numeric string
- **Description:** Firebase Cloud Messaging sender ID
- **Example:** `VITE_FIREBASE_MESSAGING_SENDER_ID=123456789`

#### `VITE_FIREBASE_APP_ID`
- **Type:** String
- **Required:** ✅ **YES**
- **Format:** Must contain `:`
- **Description:** Firebase app identifier
- **Example:** `VITE_FIREBASE_APP_ID=1:123456789:web:abcdef`

#### `VITE_FIREBASE_MEASUREMENT_ID` (Optional)
- **Type:** String
- **Required:** No
- **Description:** Google Analytics measurement ID
- **Example:** `VITE_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX`

### API Configuration

#### `VITE_API_BASE_URL`
- **Type:** String (URL format)
- **Default:** `http://localhost:3000/api/news`
- **Required:** No
- **Format:** Must start with `http://` or `https://`
- **Description:** Backend news API base URL
- **Example:** `VITE_API_BASE_URL=https://api.yourdomain.com/api/news`

#### `VITE_PREFERENCES_API_BASE_URL`
- **Type:** String (URL format)
- **Default:** `http://localhost:3000`
- **Required:** No
- **Format:** Must start with `http://` or `https://`
- **Description:** Backend preferences API base URL
- **Example:** `VITE_PREFERENCES_API_BASE_URL=https://api.yourdomain.com`

### Session Configuration

#### `VITE_SESSION_TIMEOUT_MINUTES`
- **Type:** Number
- **Default:** `30`
- **Required:** No
- **Valid Range:** 1-1440 (1 minute to 24 hours)
- **Description:** User session timeout in minutes
- **Example:** `VITE_SESSION_TIMEOUT_MINUTES=60`

---

## Security Best Practices

### 1. Never Commit Secrets
✅ **DO:**
- Use `.env.example` templates
- Add `.env` to `.gitignore`
- Store secrets in environment-specific files

❌ **DON'T:**
- Commit `.env` files with real credentials
- Hardcode secrets in source code
- Share secrets via chat/email

### 2. Use Different Credentials Per Environment
```
Development: .env.development
Production:  .env.production
Testing:     .env.test
```

### 3. Rotate Credentials Regularly
- Change Firebase keys every 90 days
- Regenerate email app passwords quarterly
- Update API keys when team members leave

### 4. Validate Environment on Startup
The app automatically validates all environment variables:
- **Backend:** Exit with error if critical variables are invalid
- **Frontend:** Log warnings for missing/invalid variables

### 5. Use App Passwords for Email
For Gmail, create an [App Password](https://myaccount.google.com/apppasswords):
1. Enable 2-Factor Authentication
2. Go to Security → App passwords
3. Generate password for "Mail"
4. Use the 16-character code (no spaces)

### 6. Secure Firebase Admin Key
The `FIREBASE_PRIVATE_KEY` grants full database access:
- Never commit to git
- Store in secure secret managers (AWS Secrets Manager, Azure Key Vault)
- Use escaped newlines in `.env`: `\n`
- Keep quotes around the entire key

### 7. Production Environment Variables
For production deployment:
- Use Firebase Hosting environment variables
- Set secrets via Firebase CLI:
  ```bash
  firebase functions:config:set email.password="xxx"
  ```
- Use Cloud Secret Manager for sensitive values

---

## Troubleshooting

### Error: "Required environment variable is missing"
**Solution:** Check that all required variables are set in your `.env` file.

### Error: "PORT must be a number"
**Solution:** Ensure PORT contains only digits (e.g., `3000`, not `"3000"` or `three thousand`)

### Warning: "Incomplete Firebase configuration"
**Solution:** Either provide all three Firebase variables or leave all empty for RSS-only mode.

### Warning: "HTTPS enabled but API URL uses HTTP"
**Solution:** If using HTTPS frontend, update API URLs to use HTTPS or disable frontend HTTPS.

### Error: "FIREBASE_PRIVATE_KEY must be a valid PEM key"
**Solution:** Ensure the key includes header/footer:
```
"-----BEGIN PRIVATE KEY-----\nYOUR_KEY_HERE\n-----END PRIVATE KEY-----\n"
```

### Gmail Authentication Error
**Solutions:**
1. Use App Password (not regular password)
2. Remove spaces from app password
3. Enable "Less secure app access" (not recommended)
4. Check email address is correct

---

## Validation API

### Backend
```javascript
const { validateEnvironment, getEnvironmentSummary } = require('./config/envValidator');

// Validate
const result = validateEnvironment();
if (!result.isValid()) {
  console.error(result.toString());
}

// Get summary (masks sensitive values)
const summary = getEnvironmentSummary();
console.log(summary);
```

### Frontend
```javascript
import { validateEnvironment, getEnvironmentSummary } from './config/envValidator';

// Validate
const result = validateEnvironment();
const report = result.getReport();

// Get summary
const summary = getEnvironmentSummary();
```

---

## Example Configurations

### Development (Local)
```bash
# Backend (.env)
PORT=3000
NODE_ENV=development
USE_HTTPS=false
EMAIL_USER=test@gmail.com
EMAIL_PASSWORD=testapppassword
ALLOWED_ORIGINS=http://localhost:5173,https://localhost:5173

# Frontend (.env)
VITE_USE_HTTPS=false
VITE_API_BASE_URL=http://localhost:3000/api/news
VITE_SESSION_TIMEOUT_MINUTES=30
```

### Production
```bash
# Backend (environment variables in hosting)
PORT=8080
NODE_ENV=production
USE_HTTPS=true
FRONTEND_URL=https://yourdomain.com
ALLOWED_ORIGINS=https://yourdomain.com

# Frontend (built into app)
VITE_API_BASE_URL=https://api.yourdomain.com/api/news
VITE_SESSION_TIMEOUT_MINUTES=60
```

---

## Additional Resources

- [Firebase Admin SDK Setup](https://firebase.google.com/docs/admin/setup)
- [Gmail App Passwords](https://support.google.com/accounts/answer/185833)
- [Vite Environment Variables](https://vitejs.dev/guide/env-and-mode.html)
- [OWASP Secrets Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
