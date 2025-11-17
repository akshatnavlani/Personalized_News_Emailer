# Security Playbook - Personalized News Emailer

**Version**: 1.0  
**Last Updated**: November 17, 2025  
**SM-19**: Web Vulnerability Protection Complete

## Table of Contents
1. [Security Overview](#security-overview)
2. [Vulnerability Prevention](#vulnerability-prevention)
3. [Security Testing](#security-testing)
4. [Incident Response](#incident-response)
5. [Security Monitoring](#security-monitoring)
6. [Best Practices](#best-practices)

---

## Security Overview

### Security Layers

The application implements **defense-in-depth** with multiple security layers:

1. **Input Validation & Sanitization**
   - XSS sanitization at 4 levels (strict, moderate, permissive, email)
   - NoSQL injection prevention via query validation
   - Request body sanitization middleware

2. **Authentication & Authorization**
   - Firebase Authentication (managed)
   - Session timeout (30 minutes with activity tracking)
   - Email verification required

3. **Network Security**
   - HTTPS enforcement in production
   - HSTS with preload directive
   - Content Security Policy with nonces

4. **Rate Limiting**
   - API endpoints: 100 requests/15 minutes
   - Auth endpoints: 5 requests/15 minutes
   - Email endpoints: 10 requests/hour
   - RSS feeds: 30 requests/5 minutes

5. **Data Protection**
   - Firestore security rules
   - Sensitive data excluded from sanitization
   - No passwords/tokens in logs

### OWASP Top 10 Coverage

| Vulnerability | Status | Implementation |
|--------------|--------|----------------|
| A01: Broken Access Control | ✅ Protected | Firebase Auth + Firestore rules |
| A02: Cryptographic Failures | ✅ Protected | HTTPS/TLS 1.2+, Firestore encryption |
| A03: Injection | ✅ Protected | XSS sanitization + NoSQL validation |
| A04: Insecure Design | ✅ Protected | Defense in depth architecture |
| A05: Security Misconfiguration | ✅ Protected | Helmet.js, CSP, error handling |
| A06: Vulnerable Components | ✅ Monitored | npm audit + automated scanning |
| A07: Authentication Failures | ✅ Protected | Firebase Auth + session management |
| A08: Data Integrity Failures | ✅ Protected | Input validation + JSON-only |
| A09: Logging Failures | ✅ Monitored | Monitoring service + audit logs |
| A10: SSRF | ✅ Protected | URL validation + private IP blocking |

---

## Vulnerability Prevention

### XSS (Cross-Site Scripting) Prevention

**Service**: `xssSanitizationService.js`

#### Usage

```javascript
const { xssSanitizationService, SANITIZATION_LEVELS } = require('./services/xssSanitizationService');

// Strict - strips all HTML
const plain = xssSanitizationService.sanitizeText(userInput);

// Moderate - basic formatting allowed
const moderate = xssSanitizationService.sanitizeUserInput(userInput);

// Permissive - rich text allowed
const rich = xssSanitizationService.sanitizeRichText(editorContent);

// Email - email-safe HTML
const email = xssSanitizationService.sanitizeEmail(emailContent);
```

#### Automatic Protection

The XSS sanitization middleware automatically sanitizes all `POST/PUT/PATCH` request bodies:

```javascript
// Applied to all routes in server.js
app.use(xssSanitizationMiddleware);
```

**Excluded fields** (never sanitized):
- `password`, `newPassword`, `currentPassword`
- `token`, `refreshToken`, `accessToken`
- `secret`, `apiKey`, `privateKey`

#### What's Blocked

- `<script>` tags
- Event handlers (`onclick`, `onerror`, etc.)
- `javascript:` URLs
- `data:` URLs
- `vbscript:` URLs
- Embedded objects/iframes

### NoSQL Injection Prevention

**Service**: `firestoreQueryValidator.js`

#### Usage

```javascript
const { firestoreQueryValidator } = require('./services/firestoreQueryValidator');

const query = {
  collection: 'users',
  constraints: [
    { field: 'email', operator: '==', value: userEmail }
  ],
  options: { limit: 10 }
};

const validation = firestoreQueryValidator.validateQuery(query);

if (!validation.isValid) {
  console.error('Invalid query:', validation.errors);
  return res.status(400).json({ error: 'Invalid query' });
}

// Use validation.sanitized for safe query
const results = await db.collection(validation.sanitized.collection)
  .where(validation.sanitized.constraints[0].field, 
         validation.sanitized.constraints[0].operator, 
         validation.sanitized.constraints[0].value)
  .get();
```

#### What's Blocked

- Unauthorized collections
- Invalid operators (e.g., `$ne`, `$where`)
- Dangerous field patterns (`password`, `token`, `__proto__`)
- Path traversal attempts (`../`)
- Objects with `$` or `__` prefixed keys
- Queries exceeding complexity limits

#### Complexity Limits

- Max constraints: 10
- Max `in` array size: 30
- Max `array-contains-any` size: 10
- Max field path depth: 5
- Max limit: 1000

### Content Security Policy

**Middleware**: `enhancedCSP.js`

#### Production CSP

```
default-src 'self'
script-src 'self' 'nonce-{random}'
style-src 'self' 'nonce-{random}' https://fonts.googleapis.com
font-src 'self' https://fonts.gstatic.com
img-src 'self' https: data:
connect-src 'self' https://identitytoolkit.googleapis.com
frame-ancestors 'none'
object-src 'none'
upgrade-insecure-requests
```

#### Nonce Usage

```html
<!-- Server generates nonce per request -->
<script nonce="<%= nonce %>">
  // Inline script
</script>
```

---

## Security Testing

### Automated Vulnerability Scanning

**Service**: `vulnerabilityScanService.js`

#### Run Manual Scan

```bash
# Via API
curl -X POST http://localhost:3000/api/security/scan

# Get latest report
curl http://localhost:3000/api/security/scan/report
```

#### Scan Components

1. **Dependency Scanning** (`npm audit`)
   - Detects CVEs in dependencies
   - Extracts vulnerability details
   - Categorizes by severity

2. **OWASP Top 10 Compliance**
   - Validates all 10 categories
   - Scores each category (0-100)
   - Generates overall compliance score

3. **Configuration Security**
   - Environment variable validation
   - HTTPS enforcement checks
   - Rate limiting validation
   - CORS configuration audit

4. **Firestore Rules Analysis**
   - Detects permissive rules
   - Validates authentication requirements
   - Checks input validation functions

#### Scan Schedule

- **Automated**: Every deployment (CI/CD pipeline)
- **Manual**: On-demand via API
- **Frequency**: Weekly recommended

### Penetration Testing

#### XSS Testing

```bash
# Test XSS sanitization
curl -X POST http://localhost:3000/api/user/preferences \
  -H "Content-Type: application/json" \
  -d '{"bio":"<script>alert(1)</script>Normal text"}'

# Expected: Script tags removed, "Normal text" remains
```

#### NoSQL Injection Testing

```bash
# Test query validation
curl -X POST http://localhost:3000/api/test-query \
  -H "Content-Type: application/json" \
  -d '{
    "collection": "users",
    "constraints": [{
      "field": "__proto__",
      "operator": "$ne",
      "value": null
    }]
  }'

# Expected: 400 Bad Request - Invalid query
```

#### Rate Limiting Testing

```bash
# Test rate limits
for i in {1..10}; do
  curl http://localhost:3000/api/news
done

# Expected: 429 Too Many Requests after limit exceeded
```

### Security Test Suite

Run comprehensive security tests:

```bash
# Backend unit tests (includes security tests)
cd src/backend && npm run test:unit

# Backend integration tests
npm run test:integration

# Check for specific security test results
npm run test:unit -- --testNamePattern="XSS|NoSQL|CSP|security"
```

---

## Incident Response

### Security Incident Severity Levels

| Level | Description | Response Time | Action |
|-------|-------------|--------------|--------|
| **Critical** | Active exploit, data breach | Immediate | Disable affected services, notify team |
| **High** | Exploitable vulnerability found | 4 hours | Apply patch, deploy hotfix |
| **Medium** | Potential vulnerability, no active exploit | 24 hours | Schedule patch, test thoroughly |
| **Low** | Minor security concern, informational | 1 week | Plan fix in next release |

### Incident Response Steps

#### 1. Detection

**Automated Alerts**:
- Monitoring service detects anomalies
- Rate limiting triggers indicate attack
- Vulnerability scan finds critical issues

**Manual Reports**:
- User reports suspicious behavior
- Developer notices security issue
- External security researcher notification

#### 2. Assessment

```bash
# Check recent logs
tail -n 100 src/backend/logs/app.log

# Review vulnerability scan
curl http://localhost:3000/api/security/scan/report

# Check rate limiting statistics
curl http://localhost:3000/api/monitoring/stats
```

**Questions to answer**:
- What is the scope of the incident?
- Is data compromised?
- Are users affected?
- Is the vulnerability actively exploited?

#### 3. Containment

**Immediate actions**:

```bash
# Enable rate limiting in emergency mode
export RATE_LIMIT_MULTIPLIER=0.1

# Disable affected endpoint (if needed)
# Edit server.js to comment out route

# Force all users to re-authenticate
# Update Firebase Auth settings
```

**Communication**:
- Notify development team
- Inform stakeholders if user data affected
- Prepare incident report

#### 4. Eradication

```bash
# Apply security patch
git checkout -b hotfix/security-YYYYMMDD
# Make fixes
npm run test:all
git commit -m "fix(security): Patch XSS vulnerability"

# Deploy hotfix
git push origin hotfix/security-YYYYMMDD
# Follow deployment process
```

#### 5. Recovery

```bash
# Verify fix is deployed
curl https://api.yourapp.com/health

# Run post-deployment security scan
curl -X POST https://api.yourapp.com/api/security/scan

# Monitor for anomalies
# Check logs and metrics for 24-48 hours
```

#### 6. Post-Incident

**Documentation**:
- Document incident timeline
- Record root cause analysis
- List lessons learned
- Update this playbook

**Prevention**:
- Add regression tests
- Update security policies
- Improve monitoring
- Train team on new threats

---

## Security Monitoring

### Real-Time Monitoring

**Monitoring Service**: `monitoringService.js`

#### Key Metrics

1. **Request Metrics**
   - Total requests
   - Response times (avg, p95, p99)
   - Error rates

2. **Security Metrics**
   - Failed authentication attempts
   - Rate limit violations
   - Sanitization operations
   - Query validations rejected

3. **System Health**
   - Memory usage
   - CPU usage
   - Uptime

#### Access Monitoring Dashboard

```bash
# Get current metrics
curl http://localhost:3000/api/monitoring/metrics

# Get security-specific stats
curl http://localhost:3000/api/security/scan/status
```

### Log Analysis

**Log Locations**:
- Application logs: `src/backend/logs/app.log`
- Error logs: `src/backend/logs/error.log`
- Access logs: Server platform (Render/Railway)

#### Security-Relevant Log Patterns

```bash
# Find authentication failures
grep "Authentication failed" src/backend/logs/app.log

# Find rate limit violations
grep "429" src/backend/logs/app.log

# Find XSS attempts blocked
grep "threats blocked" src/backend/logs/app.log

# Find NoSQL injection attempts
grep "Invalid query" src/backend/logs/app.log
```

### Alerting Rules

Configure alerts for:

1. **High Error Rate**: >5% of requests fail
2. **Rate Limit Violations**: >10 violations/minute
3. **Authentication Failures**: >5 failures from same IP
4. **Critical Vulnerabilities**: Scan finds critical CVEs
5. **Unusual Traffic**: 3x normal request volume

---

## Best Practices

### Development

1. **Never Trust User Input**
   ```javascript
   // ❌ Bad
   const query = { field: req.body.field };
   
   // ✅ Good
   const validation = firestoreQueryValidator.validateFieldPath(req.body.field);
   if (!validation.isValid) throw new Error('Invalid field');
   ```

2. **Sanitize Output**
   ```javascript
   // ❌ Bad
   res.send(`<h1>Hello ${user.name}</h1>`);
   
   // ✅ Good
   const safeName = xssSanitizationService.sanitizeText(user.name);
   res.send(`<h1>Hello ${safeName}</h1>`);
   ```

3. **Use Parameterized Queries**
   ```javascript
   // ❌ Bad
   const users = await db.collection('users')
     .where(userField, userOperator, userValue).get();
   
   // ✅ Good
   const validation = firestoreQueryValidator.validateQuery({
     collection: 'users',
     constraints: [{ field: userField, operator: userOperator, value: userValue }]
   });
   if (!validation.isValid) return res.status(400).json({ error: 'Invalid query' });
   const users = await db.collection(validation.sanitized.collection)...
   ```

4. **Validate on Server**
   - Never rely only on client-side validation
   - Always validate on backend
   - Use schema validation libraries

5. **Keep Dependencies Updated**
   ```bash
   # Check for updates weekly
   npm audit
   npm outdated
   
   # Update and test
   npm update
   npm run test:all
   ```

### Deployment

1. **Pre-Deployment Checklist**
   - [ ] All tests passing
   - [ ] Security scan run (no critical issues)
   - [ ] Dependencies audited
   - [ ] Environment variables validated
   - [ ] Rate limits configured
   - [ ] HTTPS enabled
   - [ ] CSP headers configured

2. **Environment Variables**
   ```bash
   # Never commit secrets
   echo ".env" >> .gitignore
   
   # Use environment-specific configs
   NODE_ENV=production
   USE_HTTPS=true
   RATE_LIMIT_ENABLED=true
   ```

3. **Regular Security Tasks**
   - **Daily**: Monitor logs and metrics
   - **Weekly**: Review security scan results
   - **Monthly**: Update dependencies
   - **Quarterly**: Full security audit

### Code Review

Security checklist for pull requests:

- [ ] No hardcoded secrets or API keys
- [ ] User input is validated and sanitized
- [ ] Authentication/authorization properly implemented
- [ ] Error messages don't leak sensitive info
- [ ] Logging doesn't include passwords/tokens
- [ ] Rate limiting applied to new endpoints
- [ ] Tests include security scenarios
- [ ] Documentation updated

---

## Emergency Contacts

**Development Team**:
- Lead: [Contact Info]
- Security Lead: [Contact Info]

**External**:
- Firebase Support: https://firebase.google.com/support
- Security Researcher Reports: [Email]

**Resources**:
- OWASP Cheat Sheets: https://cheatsheetseries.owasp.org/
- Firebase Security: https://firebase.google.com/docs/rules
- Node.js Security: https://nodejs.org/en/docs/guides/security/

---

**Document Control**:
- **Version**: 1.0
- **Last Review**: November 17, 2025
- **Next Review**: February 17, 2026
- **Owner**: Development Team
- **Approval**: Security Lead
