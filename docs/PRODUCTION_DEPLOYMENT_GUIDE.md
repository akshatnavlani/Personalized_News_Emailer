# Production Deployment Security Guide

Complete guide for secure deployment of the Personalized News Emailer application.

## Table of Contents

1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [Environment Configuration](#environment-configuration)
3. [Firebase Setup](#firebase-setup)
4. [SSL/TLS Configuration](#ssltls-configuration)
5. [Security Headers Verification](#security-headers-verification)
6. [Secrets Management](#secrets-management)
7. [Monitoring Setup](#monitoring-setup)
8. [Deployment Steps](#deployment-steps)
9. [Post-Deployment Verification](#post-deployment-verification)
10. [Incident Response](#incident-response)

---

## Pre-Deployment Checklist

### Code Quality
- [ ] All security tests passing (179/181 backend, 33/33 frontend)
- [ ] No critical/high vulnerabilities in `npm audit`
- [ ] Code review completed by security-aware team member
- [ ] All environment variables documented
- [ ] No hardcoded secrets in codebase
- [ ] `.env` files not committed to repository
- [ ] Production build tested locally

### Security Configuration
- [ ] Firestore security rules deployed to production project
- [ ] Firebase security rules tested with emulator
- [ ] CSP policy validated (no violations in testing)
- [ ] Rate limiting configured and tested
- [ ] CORS origins restricted to production domains
- [ ] Error handling configured (no stack traces in production)

### Dependencies
- [ ] All dependencies up-to-date
- [ ] No unused dependencies
- [ ] License compliance verified
- [ ] Third-party integrations tested

---

## Environment Configuration

### Backend Environment Variables

Create `src/backend/.env.production`:

```bash
# =====================================================
# NODE ENVIRONMENT
# =====================================================
NODE_ENV=production
PORT=3000

# =====================================================
# FIREBASE CONFIGURATION
# =====================================================
FIREBASE_PROJECT_ID=your-production-project-id
FIREBASE_PRIVATE_KEY_ID=your-private-key-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_CLIENT_ID=your-client-id
FIREBASE_AUTH_URI=https://accounts.google.com/o/oauth2/auth
FIREBASE_TOKEN_URI=https://oauth2.googleapis.com/token
FIREBASE_AUTH_PROVIDER_CERT_URL=https://www.googleapis.com/oauth2/v1/certs
FIREBASE_CLIENT_CERT_URL=https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-xxxxx%40your-project.iam.gserviceaccount.com

# Firebase Database URL
FIREBASE_DATABASE_URL=https://your-project.firebaseio.com

# Enable audit logging (optional)
FIREBASE_AUDIT_LOG=true

# =====================================================
# NEWS API CONFIGURATION
# =====================================================
NEWS_API_KEY=your-production-newsapi-key
NEWS_API_BASE_URL=https://newsapi.org/v2

# Rate limiting for News API (requests per day)
NEWS_API_RATE_LIMIT=1000

# =====================================================
# EMAIL SERVICE CONFIGURATION
# =====================================================
# Gmail configuration (recommended: App Password)
EMAIL_SERVICE=gmail
EMAIL_USER=your-app-email@gmail.com
EMAIL_PASSWORD=your-16-char-app-password

# Alternative: SendGrid
# EMAIL_SERVICE=sendgrid
# SENDGRID_API_KEY=your-sendgrid-api-key

# Email sender info
EMAIL_FROM_NAME=Personalized News Emailer
EMAIL_FROM_ADDRESS=your-app-email@gmail.com

# Email rate limiting
EMAIL_RATE_LIMIT=100
EMAIL_RATE_LIMIT_WINDOW=3600000

# =====================================================
# SECURITY CONFIGURATION
# =====================================================
# Session secret (generate with: openssl rand -base64 32)
SESSION_SECRET=your-256-bit-random-secret-here

# JWT secret (generate with: openssl rand -base64 32)
JWT_SECRET=your-jwt-secret-here

# CORS allowed origins (comma-separated)
CORS_ORIGINS=https://your-production-domain.com,https://www.your-production-domain.com

# API URL for frontend
API_URL=https://api.your-production-domain.com

# =====================================================
# RATE LIMITING CONFIGURATION
# =====================================================
# API rate limiting
API_RATE_LIMIT_WINDOW_MS=900000
API_RATE_LIMIT_MAX=100

# Auth rate limiting
AUTH_RATE_LIMIT_WINDOW_MS=900000
AUTH_RATE_LIMIT_MAX=5

# Email rate limiting
EMAIL_RATE_LIMIT_WINDOW_MS=3600000
EMAIL_RATE_LIMIT_MAX=10

# RSS rate limiting
RSS_RATE_LIMIT_WINDOW_MS=300000
RSS_RATE_LIMIT_MAX=30

# =====================================================
# LOGGING CONFIGURATION
# =====================================================
LOG_LEVEL=info
LOG_FORMAT=json

# Error tracking (optional - Sentry)
# SENTRY_DSN=your-sentry-dsn

# =====================================================
# HTTPS CONFIGURATION
# =====================================================
# Force HTTPS redirect
FORCE_HTTPS=true

# HSTS max age (1 year in seconds)
HSTS_MAX_AGE=31536000

# =====================================================
# PERFORMANCE CONFIGURATION
# =====================================================
# Request timeout (30 seconds)
REQUEST_TIMEOUT=30000

# Max request size (10MB)
MAX_REQUEST_SIZE=10485760

# Connection pool size
DB_POOL_SIZE=10
```

### Frontend Environment Variables

Create `src/frontend/.env.production`:

```bash
# =====================================================
# FIREBASE CONFIGURATION (Public Client)
# =====================================================
VITE_FIREBASE_API_KEY=your-public-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-production-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
VITE_FIREBASE_APP_ID=your-firebase-app-id
VITE_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX

# =====================================================
# API CONFIGURATION
# =====================================================
VITE_API_BASE_URL=https://api.your-production-domain.com
VITE_API_TIMEOUT=30000

# =====================================================
# FEATURE FLAGS
# =====================================================
VITE_ENABLE_ANALYTICS=true
VITE_ENABLE_ERROR_TRACKING=true

# =====================================================
# ENVIRONMENT
# =====================================================
VITE_ENV=production
```

### Generating Secrets

```bash
# Generate SESSION_SECRET
openssl rand -base64 32

# Generate JWT_SECRET
openssl rand -base64 32

# Generate nonce for CSP
node -e "console.log(require('crypto').randomBytes(16).toString('base64'))"
```

---

## Firebase Setup

### 1. Create Production Firebase Project

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize project
firebase init

# Select:
# - Firestore
# - Hosting (if using Firebase Hosting)
# - Functions (if using Cloud Functions)
```

### 2. Configure Firebase Security Rules

Deploy Firestore security rules:

```bash
# Test rules locally
firebase emulators:start --only firestore

# Deploy rules to production
firebase deploy --only firestore:rules
```

### 3. Create Service Account

1. Go to Firebase Console > Project Settings > Service Accounts
2. Click "Generate New Private Key"
3. Save JSON file securely (do NOT commit to git)
4. Extract values for `.env.production`:
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_PRIVATE_KEY_ID`
   - `FIREBASE_PRIVATE_KEY`
   - `FIREBASE_CLIENT_EMAIL`
   - `FIREBASE_CLIENT_ID`

### 4. Configure Firebase Authentication

1. Enable authentication methods:
   - Email/Password
   - Google Sign-In
2. Add authorized domains:
   - `your-production-domain.com`
   - `www.your-production-domain.com`
3. Configure email templates (verification, password reset)

### 5. Set Up Firebase Hosting (Optional)

```bash
# Configure hosting
firebase init hosting

# Deploy
firebase deploy --only hosting
```

---

## SSL/TLS Configuration

### Using Let's Encrypt (Recommended)

```bash
# Install Certbot
sudo apt-get update
sudo apt-get install certbot

# Obtain certificate
sudo certbot certonly --standalone -d your-production-domain.com -d www.your-production-domain.com

# Certificates will be in:
# /etc/letsencrypt/live/your-production-domain.com/fullchain.pem
# /etc/letsencrypt/live/your-production-domain.com/privkey.pem

# Auto-renewal (add to crontab)
0 0 * * * certbot renew --quiet
```

### Nginx Configuration

```nginx
# /etc/nginx/sites-available/news-emailer

# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name your-production-domain.com www.your-production-domain.com;
    return 301 https://$server_name$request_uri;
}

# HTTPS server
server {
    listen 443 ssl http2;
    server_name your-production-domain.com www.your-production-domain.com;

    # SSL configuration
    ssl_certificate /etc/letsencrypt/live/your-production-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-production-domain.com/privkey.pem;
    
    # SSL protocols and ciphers
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers 'ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384';
    ssl_prefer_server_ciphers on;
    
    # SSL session cache
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;
    
    # OCSP stapling
    ssl_stapling on;
    ssl_stapling_verify on;
    ssl_trusted_certificate /etc/letsencrypt/live/your-production-domain.com/chain.pem;
    
    # Security headers (handled by application, but can be here as backup)
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    
    # Proxy to Node.js application
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # Security: Block common attack paths
    location ~ /\. {
        deny all;
    }
    
    location ~ /\.env {
        deny all;
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/news-emailer /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## Security Headers Verification

### Test Security Headers

```bash
# Test with curl
curl -I https://your-production-domain.com

# Expected headers:
# Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
# X-Frame-Options: DENY
# X-Content-Type-Options: nosniff
# X-XSS-Protection: 1; mode=block
# Content-Security-Policy: default-src 'none'; script-src 'self' ...
# Referrer-Policy: no-referrer
# Permissions-Policy: geolocation=(), microphone=(), camera=()
```

### Online Security Scanners

1. **Mozilla Observatory**: https://observatory.mozilla.org/
   - Target score: A+ or A
   
2. **Security Headers**: https://securityheaders.com/
   - Target score: A or A+
   
3. **SSL Labs**: https://www.ssllabs.com/ssltest/
   - Target score: A+ (TLS 1.2+ only)

---

## Secrets Management

### Using Environment Variables (Basic)

```bash
# On production server, create secure env file
sudo nano /etc/news-emailer/.env.production

# Set strict permissions
sudo chmod 600 /etc/news-emailer/.env.production
sudo chown node-app:node-app /etc/news-emailer/.env.production

# Load in systemd service
Environment="NODE_ENV=production"
EnvironmentFile=/etc/news-emailer/.env.production
```

### Using Secret Management Services (Recommended)

#### Option 1: Google Cloud Secret Manager

```bash
# Install SDK
npm install @google-cloud/secret-manager

# Create secret
gcloud secrets create firebase-service-account \
    --data-file=./service-account.json

# Access in code
const {SecretManagerServiceClient} = require('@google-cloud/secret-manager');
const client = new SecretManagerServiceClient();

async function getSecret(name) {
  const [version] = await client.accessSecretVersion({
    name: `projects/PROJECT_ID/secrets/${name}/versions/latest`,
  });
  return version.payload.data.toString();
}
```

#### Option 2: HashiCorp Vault

```bash
# Install Vault CLI
curl -fsSL https://apt.releases.hashicorp.com/gpg | sudo apt-key add -
sudo apt-add-repository "deb [arch=amd64] https://apt.releases.hashicorp.com $(lsb_release -cs) main"
sudo apt-get update && sudo apt-get install vault

# Store secrets
vault kv put secret/news-emailer/firebase service_account=@service-account.json
vault kv put secret/news-emailer/email password=your-email-password

# Retrieve in application
const vault = require('node-vault')();
const secrets = await vault.read('secret/news-emailer/firebase');
```

#### Option 3: AWS Secrets Manager

```javascript
const AWS = require('aws-sdk');
const secretsManager = new AWS.SecretsManager({ region: 'us-east-1' });

async function getSecret(secretName) {
  const data = await secretsManager.getSecretValue({ SecretId: secretName }).promise();
  return JSON.parse(data.SecretString);
}
```

---

## Monitoring Setup

### 1. Application Monitoring

#### Sentry (Error Tracking)

```bash
# Install Sentry SDK
npm install @sentry/node @sentry/express

# Backend integration (server.js)
const Sentry = require('@sentry/node');

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
});

app.use(Sentry.Handlers.requestHandler());
app.use(Sentry.Handlers.errorHandler());
```

#### LogRocket (Frontend Monitoring)

```bash
# Install LogRocket
npm install logrocket

# Frontend integration (main.jsx)
import LogRocket from 'logrocket';

if (import.meta.env.PROD) {
  LogRocket.init('your-app-id/your-app-name');
}
```

### 2. Server Monitoring

#### PM2 Process Manager

```bash
# Install PM2
npm install -g pm2

# Create ecosystem.config.js
module.exports = {
  apps: [{
    name: 'news-emailer-backend',
    script: './src/backend/src/server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: '/var/log/news-emailer/error.log',
    out_file: '/var/log/news-emailer/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    max_memory_restart: '1G',
    max_restarts: 10,
    min_uptime: '10s'
  }]
};

# Start application
pm2 start ecosystem.config.js --env production

# Setup startup script
pm2 startup
pm2 save

# Monitor
pm2 monit
```

### 3. Security Monitoring

#### Log Aggregation (ELK Stack)

```bash
# Install Elasticsearch, Logstash, Kibana
# Configure Logstash to parse application logs

# logstash.conf
input {
  file {
    path => "/var/log/news-emailer/*.log"
    type => "application"
  }
}

filter {
  if [type] == "application" {
    json {
      source => "message"
    }
  }
}

output {
  elasticsearch {
    hosts => ["localhost:9200"]
    index => "news-emailer-%{+YYYY.MM.dd}"
  }
}
```

#### Fail2Ban (Intrusion Prevention)

```bash
# Install Fail2Ban
sudo apt-get install fail2ban

# Create filter: /etc/fail2ban/filter.d/news-emailer.conf
[Definition]
failregex = ^.*"event":"auth_failure".*"ip":"<HOST>".*$
ignoreregex =

# Create jail: /etc/fail2ban/jail.d/news-emailer.conf
[news-emailer]
enabled = true
port = http,https
filter = news-emailer
logpath = /var/log/news-emailer/security.log
maxretry = 5
bantime = 3600
findtime = 600

# Restart Fail2Ban
sudo systemctl restart fail2ban
```

---

## Deployment Steps

### 1. Prepare Build

```bash
# Backend
cd src/backend
npm ci --production
npm run build  # If using TypeScript

# Frontend
cd src/frontend
npm ci
npm run build
```

### 2. Deploy to Server

```bash
# Using rsync
rsync -avz --exclude 'node_modules' --exclude '.env*' \
  ./ user@production-server:/var/www/news-emailer/

# On server, install dependencies
ssh user@production-server
cd /var/www/news-emailer/src/backend
npm ci --production

cd /var/www/news-emailer/src/frontend
npm ci
npm run build
```

### 3. Configure Systemd Service

```bash
# Create service file: /etc/systemd/system/news-emailer.service
[Unit]
Description=Personalized News Emailer Backend
After=network.target

[Service]
Type=simple
User=node-app
WorkingDirectory=/var/www/news-emailer/src/backend
EnvironmentFile=/etc/news-emailer/.env.production
ExecStart=/usr/bin/node src/server.js
Restart=on-failure
RestartSec=10
StandardOutput=append:/var/log/news-emailer/out.log
StandardError=append:/var/log/news-emailer/error.log

[Install]
WantedBy=multi-user.target

# Enable and start
sudo systemctl daemon-reload
sudo systemctl enable news-emailer
sudo systemctl start news-emailer
sudo systemctl status news-emailer
```

### 4. Deploy Firebase Rules

```bash
firebase deploy --only firestore:rules --project your-production-project-id
```

### 5. Verify Deployment

```bash
# Check application is running
curl https://your-production-domain.com/api/health

# Check logs
sudo journalctl -u news-emailer -f

# Or with PM2
pm2 logs news-emailer-backend
```

---

## Post-Deployment Verification

### 1. Functional Testing

```bash
# Test authentication
curl -X POST https://your-production-domain.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"TestPass123!"}'

# Test rate limiting
for i in {1..10}; do
  curl https://your-production-domain.com/api/news
done
```

### 2. Security Testing

```bash
# Test HTTPS redirect
curl -I http://your-production-domain.com
# Should return 301 redirect to HTTPS

# Test security headers
curl -I https://your-production-domain.com
# Verify all security headers present

# Test SSRF protection
curl -X POST https://your-production-domain.com/api/rss/add \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"url":"http://localhost:8080/feed.xml"}'
# Should return error

# Test SQL injection (should be blocked)
curl -X POST https://your-production-domain.com/api/preferences \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"category":"news OR 1=1"}'
# Should return validation error
```

### 3. Performance Testing

```bash
# Install Apache Bench
sudo apt-get install apache2-utils

# Load test
ab -n 1000 -c 10 https://your-production-domain.com/api/health

# Expected: < 100ms response time for 95th percentile
```

### 4. Monitoring Verification

- [ ] Application logs visible in logging service
- [ ] Error tracking working (trigger test error)
- [ ] Performance metrics being collected
- [ ] Security alerts configured
- [ ] Uptime monitoring active

---

## Incident Response

### 1. Security Incident Detection

Monitor for:
- Unusual authentication failures
- Rate limit violations
- CSP violations
- Firestore security rule violations
- Unexpected error spikes

### 2. Incident Response Steps

1. **Detect**: Alert triggered or anomaly detected
2. **Analyze**: Review logs, determine scope
3. **Contain**: 
   - Block malicious IPs
   - Disable compromised accounts
   - Rotate credentials if needed
4. **Eradicate**: Remove malicious code/access
5. **Recover**: Restore normal operations
6. **Learn**: Document incident, update procedures

### 3. Emergency Contacts

```
Security Team Lead: security-lead@example.com
DevOps On-Call: +1-555-123-4567
Firebase Support: https://firebase.google.com/support
```

### 4. Backup and Recovery

```bash
# Backup Firestore data
gcloud firestore export gs://your-backup-bucket/backup-$(date +%Y%m%d)

# Restore from backup
gcloud firestore import gs://your-backup-bucket/backup-20241110
```

---

## Maintenance Schedule

### Daily
- [ ] Review security logs
- [ ] Check application health
- [ ] Monitor error rates

### Weekly
- [ ] Review failed authentication attempts
- [ ] Check rate limit violations
- [ ] Update critical security patches

### Monthly
- [ ] Update dependencies (minor versions)
- [ ] Review and rotate secrets
- [ ] Security scan with OWASP ZAP

### Quarterly
- [ ] Full security audit
- [ ] Penetration testing
- [ ] Update major dependencies
- [ ] Review and update security policies

### Annually
- [ ] Third-party security audit
- [ ] Disaster recovery test
- [ ] Security training for team
- [ ] Review incident response procedures

---

## Troubleshooting

### Application Won't Start

```bash
# Check logs
sudo journalctl -u news-emailer -n 50

# Check environment variables
sudo -u node-app printenv | grep FIREBASE

# Test Firebase connection
node -e "const admin = require('firebase-admin'); admin.initializeApp(); console.log('Firebase connected');"
```

### HTTPS Certificate Issues

```bash
# Check certificate expiration
sudo certbot certificates

# Renew manually
sudo certbot renew

# Test SSL configuration
openssl s_client -connect your-production-domain.com:443 -servername your-production-domain.com
```

### Rate Limiting Too Aggressive

```bash
# Adjust limits in .env.production
API_RATE_LIMIT_MAX=200  # Increase from 100

# Restart application
sudo systemctl restart news-emailer
```

---

## Resources

- [OWASP Deployment Checklist](https://cheatsheetseries.owasp.org/)
- [Firebase Security Best Practices](https://firebase.google.com/docs/rules/best-practices)
- [Node.js Production Best Practices](https://nodejs.org/en/docs/guides/production-best-practices/)
- [Nginx Security Guide](https://nginx.org/en/docs/http/ngx_http_ssl_module.html)

---

**Document Version**: 1.0  
**Last Updated**: November 10, 2024  
**Maintained By**: DevOps & Security Team
