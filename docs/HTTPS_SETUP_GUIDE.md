# HTTPS Configuration Guide

## Overview
This guide explains how to enable HTTPS for local development. HTTPS is automatically enabled in production via Firebase Hosting.

## Prerequisites
- OpenSSL (comes with Git for Windows)
- Node.js 18+
- Both frontend and backend repositories

## Quick Start

### 1. Generate SSL Certificates

**Windows (Command Prompt or PowerShell):**
```bash
# From project root
scripts\generate-certs.bat
```

**Mac/Linux or Windows (Git Bash):**
```bash
# From project root
bash scripts/generate-certs.sh
```

This will create certificates in the `certs/` directory:
- `localhost-key.pem` - Private key
- `localhost-cert.pem` - Certificate

### 2. Enable HTTPS in Frontend

**Option A: Environment Variable**
```bash
# Edit src/frontend/.env
VITE_USE_HTTPS=true
```

**Option B: npm Script**
```bash
cd src/frontend
npm run dev:https
```

### 3. Enable HTTPS in Backend (Optional)

```bash
# Edit src/backend/.env
USE_HTTPS=true
HTTPS_PORT=3443
```

Then start normally:
```bash
cd src/backend
npm run dev
```

## Configuration Details

### Frontend (Vite)
- **File:** `src/frontend/vite.config.js`
- **Default Port:** 5173 (same for HTTP and HTTPS)
- **Certificate Path:** `../../certs/`

**Environment Variables:**
```bash
VITE_USE_HTTPS=true              # Enable HTTPS
VITE_API_BASE_URL=http://localhost:3000/api/news  # Backend URL
```

### Backend (Express)
- **File:** `src/backend/src/server.js`
- **HTTP Port:** 3000 (default)
- **HTTPS Port:** 3443 (default)
- **Certificate Path:** `../../certs/`

**Environment Variables:**
```bash
USE_HTTPS=true                   # Enable HTTPS
HTTPS_PORT=3443                  # HTTPS port
ALLOWED_ORIGINS=http://localhost:5173,https://localhost:5173
```

## Browser Security Warnings

### Expected Behavior
When visiting `https://localhost:5173`, you'll see a security warning:
```
Your connection is not private
NET::ERR_CERT_AUTHORITY_INVALID
```

This is **normal** for self-signed certificates in development.

### How to Proceed

**Chrome/Edge:**
1. Click "Advanced"
2. Click "Proceed to localhost (unsafe)"

**Firefox:**
1. Click "Advanced"
2. Click "Accept the Risk and Continue"

**Safari:**
1. Click "Show Details"
2. Click "visit this website"
3. Click "Visit Website" again in the dialog

### Trust the Certificate (Optional)

**Windows:**
1. Double-click `certs/localhost-cert.pem`
2. Click "Install Certificate"
3. Select "Current User" → "Next"
4. Select "Place all certificates in the following store"
5. Click "Browse" → Select "Trusted Root Certification Authorities"
6. Click "Next" → "Finish"

**macOS:**
```bash
sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain certs/localhost-cert.pem
```

**Linux (Ubuntu/Debian):**
```bash
sudo cp certs/localhost-cert.pem /usr/local/share/ca-certificates/localhost.crt
sudo update-ca-certificates
```

## Testing

### Manual Test
1. Generate certificates
2. Start backend: `cd src/backend && npm run dev`
3. Start frontend: `cd src/frontend && npm run dev` (with VITE_USE_HTTPS=true)
4. Visit `https://localhost:5173`
5. Test login/registration

### Automated Test
```bash
cd src/backend
npm test -- https-config.test.js
```

## Troubleshooting

### Issue: "Certificates not found"
**Solution:**
```bash
# Regenerate certificates
bash scripts/generate-certs.sh
```

### Issue: "OpenSSL not found"
**Windows Solution:**
- Install Git for Windows (includes OpenSSL)
- Or download OpenSSL from: https://slproweb.com/products/Win32OpenSSL.html

**Mac Solution:**
```bash
brew install openssl
```

### Issue: "CORS blocked"
**Solution:**
Add origin to `ALLOWED_ORIGINS` in `src/backend/.env`:
```bash
ALLOWED_ORIGINS=http://localhost:5173,https://localhost:5173,https://localhost:5174
```

### Issue: "Mixed Content" warning
This happens when HTTPS frontend calls HTTP backend. Options:
1. **Keep HTTP backend** (recommended for development) - Browser allows localhost
2. **Enable HTTPS backend** - Set `USE_HTTPS=true` in backend .env

### Issue: Certificate expired
Certificates are valid for 365 days. Regenerate:
```bash
bash scripts/generate-certs.sh
```

## Production Deployment

### Firebase Hosting (Automatic)
Firebase Hosting automatically provides:
- Free SSL/TLS certificates
- Automatic certificate renewal
- HTTP/2 support
- Global CDN

**No configuration needed!**

### Custom Domain
If using a custom domain:
1. Add domain in Firebase Console
2. Update DNS records
3. Wait for SSL provisioning (up to 24 hours)

## Security Considerations

### Development
- ✅ Self-signed certificates are fine for localhost
- ✅ Modern browsers allow localhost over HTTP for development
- ⚠️ Don't use self-signed certificates in production
- ⚠️ Don't commit certificates to git (already in .gitignore)

### Production
- ✅ Use Firebase Hosting or similar service
- ✅ Enforce HTTPS (redirect HTTP → HTTPS)
- ✅ Use HSTS headers (coming in Checkpoint 5)
- ✅ Enable TLS 1.2+ only

## API Reference

### Health Check
```bash
# HTTP
curl http://localhost:3000/health

# HTTPS
curl -k https://localhost:3443/health
```

### CORS Preflight
```bash
curl -X OPTIONS http://localhost:3000/api/news/categories \
  -H "Origin: https://localhost:5173" \
  -H "Access-Control-Request-Method: GET"
```

## Additional Resources

- [MDN: How to Create Self-Signed Certificates](https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts)
- [Vite HTTPS Configuration](https://vitejs.dev/config/server-options.html#server-https)
- [Firebase Hosting SSL](https://firebase.google.com/docs/hosting/custom-domain)

## Next Steps

After setting up HTTPS:
- ✅ Checkpoint 1: HTTPS Configuration (COMPLETE)
- ⏭️ Checkpoint 2: Secure Environment Variable Management
- ⏭️ Checkpoint 3: API Security Hardening
- ⏭️ Checkpoint 4: External API Security
- ⏭️ Checkpoint 5: Security Headers & Final Audit
