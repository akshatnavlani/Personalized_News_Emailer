/**
 * Enhanced Content Security Policy Configuration
 * Implements defense-in-depth for XSS, clickjacking, and other injection attacks
 * 
 * References:
 * - OWASP CSP Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html
 * - MDN CSP Guide: https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP
 */

/**
 * Production CSP Configuration
 * Strictest policy for production environment
 */
const productionCSP = {
  // Default source - restrict everything by default
  'default-src': ["'none'"],
  
  // Script sources - only allow specific trusted sources
  'script-src': [
    "'self'",
    // Firebase SDK
    'https://www.gstatic.com',
    'https://apis.google.com',
    // Analytics (if used)
    'https://www.google-analytics.com',
    // Nonce-based inline scripts (added dynamically)
    "'nonce-{{nonce}}'",
    // Strict dynamic for modern browsers (allows nonce-loaded scripts to load others)
    "'strict-dynamic'",
    // Fallback for older browsers (ignored if strict-dynamic is supported)
    'https:',
  ],
  
  // Style sources
  'style-src': [
    "'self'",
    // Google Fonts
    'https://fonts.googleapis.com',
    // Inline styles with nonce
    "'nonce-{{nonce}}'",
  ],
  
  // Image sources
  'img-src': [
    "'self'",
    'data:', // For base64 images
    'https:', // Allow HTTPS images (news article images)
    // Firebase Storage
    'https://firebasestorage.googleapis.com',
  ],
  
  // Font sources
  'font-src': [
    "'self'",
    'https://fonts.gstatic.com',
    'data:', // For data URI fonts
  ],
  
  // Connect sources (AJAX, WebSocket, EventSource)
  'connect-src': [
    "'self'",
    // Firebase services
    'https://*.googleapis.com',
    'https://*.firebaseio.com',
    'https://*.cloudfunctions.net',
    // Your API endpoints
    process.env.API_URL || 'https://your-api-domain.com',
    // News API endpoints (if direct client calls)
    'https://newsapi.org',
    // WebSocket for real-time updates
    'wss://*.firebaseio.com',
  ],
  
  // Frame sources (for embedding)
  'frame-src': [
    "'self'",
    // Firebase Auth popup
    'https://*.firebaseapp.com',
    'https://*.google.com',
  ],
  
  // Object sources (plugins like Flash - deprecated)
  'object-src': ["'none'"],
  
  // Base URI restriction
  'base-uri': ["'self'"],
  
  // Form action restriction
  'form-action': ["'self'"],
  
  // Frame ancestors (who can embed this page)
  'frame-ancestors': ["'none'"], // Prevent any framing (clickjacking protection)
  
  // Manifest source
  'manifest-src': ["'self'"],
  
  // Media sources
  'media-src': ["'self'"],
  
  // Worker sources
  'worker-src': [
    "'self'",
    'blob:', // For worker blob URLs
  ],
  
  // Child sources (deprecated but kept for compatibility)
  'child-src': [
    "'self'",
    'https://*.firebaseapp.com',
  ],
  
  // Upgrade insecure requests
  'upgrade-insecure-requests': [],
  
  // Block mixed content
  'block-all-mixed-content': [],
};

/**
 * Development CSP Configuration
 * Relaxed policy for development with hot reload
 */
const developmentCSP = {
  'default-src': ["'none'"],
  'script-src': [
    "'self'",
    "'unsafe-eval'", // Required for hot reload
    "'unsafe-inline'", // For development inline scripts
    'https://www.gstatic.com',
    'https://apis.google.com',
    'http://localhost:*',
    'ws://localhost:*',
  ],
  'style-src': [
    "'self'",
    "'unsafe-inline'", // For development inline styles
    'https://fonts.googleapis.com',
  ],
  'img-src': [
    "'self'",
    'data:',
    'https:',
    'http://localhost:*',
    'https://firebasestorage.googleapis.com',
  ],
  'font-src': [
    "'self'",
    'https://fonts.gstatic.com',
    'data:',
  ],
  'connect-src': [
    "'self'",
    'https://*.googleapis.com',
    'https://*.firebaseio.com',
    'https://*.cloudfunctions.net',
    'https://newsapi.org',
    'http://localhost:*',
    'ws://localhost:*',
    'wss://localhost:*',
    'wss://*.firebaseio.com',
  ],
  'frame-src': [
    "'self'",
    'https://*.firebaseapp.com',
    'https://*.google.com',
  ],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'self'"], // Allow framing in dev
  'manifest-src': ["'self'"],
  'media-src': ["'self'"],
  'worker-src': ["'self'", 'blob:'],
  'child-src': ["'self'", 'https://*.firebaseapp.com'],
};

/**
 * Test CSP Configuration
 * Balanced policy for testing environment
 */
const testCSP = {
  ...developmentCSP,
  'frame-ancestors': ["'none'"], // Still block framing in tests
  'upgrade-insecure-requests': [],
};

/**
 * Generate CSP string from policy object
 */
function generateCSPString(policy, nonce = null) {
  return Object.entries(policy)
    .map(([directive, values]) => {
      if (values.length === 0) {
        return directive;
      }
      const processedValues = values.map(value => 
        nonce ? value.replace('{{nonce}}', nonce) : value
      );
      return `${directive} ${processedValues.join(' ')}`;
    })
    .join('; ');
}

/**
 * Generate a cryptographically secure nonce
 */
function generateNonce() {
  const crypto = require('crypto');
  return crypto.randomBytes(16).toString('base64');
}

/**
 * Get CSP configuration based on environment
 */
function getCSPConfig(env = process.env.NODE_ENV) {
  switch (env) {
    case 'production':
      return productionCSP;
    case 'test':
      return testCSP;
    case 'development':
    default:
      return developmentCSP;
  }
}

/**
 * CSP Middleware with nonce generation
 */
function cspMiddleware(req, res, next) {
  const nonce = generateNonce();
  const policy = getCSPConfig();
  const cspString = generateCSPString(policy, nonce);
  
  // Set CSP header
  res.setHeader('Content-Security-Policy', cspString);
  
  // Make nonce available to templates
  res.locals.cspNonce = nonce;
  
  // Log CSP violations in development
  if (process.env.NODE_ENV === 'development') {
    res.setHeader('Content-Security-Policy-Report-Only', cspString);
  }
  
  next();
}

/**
 * CSP Violation Report Endpoint Handler
 */
function cspViolationReporter(req, res) {
  const violation = req.body;
  
  console.warn('CSP Violation:', {
    blockedURI: violation['blocked-uri'],
    violatedDirective: violation['violated-directive'],
    originalPolicy: violation['original-policy'],
    documentURI: violation['document-uri'],
    effectiveDirective: violation['effective-directive'],
    statusCode: violation['status-code'],
    timestamp: new Date().toISOString(),
  });
  
  // In production, send to monitoring service
  if (process.env.NODE_ENV === 'production') {
    // TODO: Send to logging service (e.g., Sentry, LogRocket)
  }
  
  res.status(204).end();
}

/**
 * Validate CSP configuration
 */
function validateCSPConfig(config) {
  const requiredDirectives = ['default-src', 'script-src', 'object-src'];
  const missingDirectives = requiredDirectives.filter(
    directive => !config[directive]
  );
  
  if (missingDirectives.length > 0) {
    console.warn(`Missing required CSP directives: ${missingDirectives.join(', ')}`);
    return false;
  }
  
  // Check for unsafe directives in production
  if (process.env.NODE_ENV === 'production') {
    const unsafeDirectives = Object.entries(config)
      .filter(([, values]) => 
        values.some(v => v === "'unsafe-inline'" || v === "'unsafe-eval'")
      )
      .map(([directive]) => directive);
    
    if (unsafeDirectives.length > 0) {
      console.error(`Unsafe CSP directives in production: ${unsafeDirectives.join(', ')}`);
      return false;
    }
  }
  
  return true;
}

module.exports = {
  productionCSP,
  developmentCSP,
  testCSP,
  getCSPConfig,
  generateCSPString,
  generateNonce,
  cspMiddleware,
  cspViolationReporter,
  validateCSPConfig,
};
