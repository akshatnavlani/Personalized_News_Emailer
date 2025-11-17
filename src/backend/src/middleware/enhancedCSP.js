/**
 * Enhanced Content Security Policy (CSP) Configuration
 * 
 * Implements stricter CSP with nonce-based script execution
 * to prevent XSS attacks while allowing legitimate scripts.
 * 
 * Features:
 * - Nonce generation for inline scripts
 * - Strict CSP directives
 * - Environment-specific policies
 * - Report-only mode for testing
 * - CSP violation reporting
 * 
 * SM-19 Checkpoint 2: Enhanced XSS Protection
 */

const crypto = require('crypto');
const helmet = require('helmet');

/**
 * Generate cryptographic nonce for CSP
 * 
 * @returns {string} Base64-encoded nonce
 */
function generateNonce() {
  return crypto.randomBytes(16).toString('base64');
}

/**
 * Middleware to add nonce to request
 * 
 * @returns {Function} Express middleware
 */
function addNonce() {
  return (req, res, next) => {
    res.locals.cspNonce = generateNonce();
    next();
  };
}

/**
 * Get CSP configuration based on environment
 * 
 * @param {Object} options - Configuration options
 * @param {string} options.env - Environment (production, development, test)
 * @param {string} options.nonce - CSP nonce for this request
 * @param {boolean} options.reportOnly - Enable report-only mode
 * @returns {Object} Helmet CSP configuration
 */
function getCSPConfig(options = {}) {
  const {
    env = process.env.NODE_ENV || 'development',
    nonce = '',
    reportOnly = false
  } = options;

  const isProduction = env === 'production';
  const isDevelopment = env === 'development';

  // Base CSP directives (strict)
  const directives = {
    'defaultSrc': ["'self'"],
    
    // Scripts: Only nonce-based or self
    'scriptSrc': [
      "'self'",
      nonce ? `'nonce-${nonce}'` : "'unsafe-inline'", // Fallback for dev
    ],
    
    // Styles: Nonce or self
    'styleSrc': [
      "'self'",
      nonce ? `'nonce-${nonce}'` : "'unsafe-inline'", // Fallback for dev
    ],
    
    // Images: Self and data URIs (for email attachments)
    'imgSrc': [
      "'self'",
      'data:',
      'https:', // Allow external images for news
    ],
    
    // Fonts: Self only
    'fontSrc': ["'self'"],
    
    // Connect: Self and API endpoints
    'connectSrc': [
      "'self'",
      'https://identitytoolkit.googleapis.com', // Firebase Auth
      'https://securetoken.googleapis.com', // Firebase Auth
      'https://firestore.googleapis.com', // Firestore
    ],
    
    // Frames: None (prevent clickjacking)
    'frameSrc': ["'none'"],
    
    // Objects: None (block plugins)
    'objectSrc': ["'none'"],
    
    // Media: Self only
    'mediaSrc': ["'self'"],
    
    // Form submissions: Self only
    'formAction': ["'self'"],
    
    // Frame ancestors: None (additional clickjacking protection)
    'frameAncestors': ["'none'"],
    
    // Base URI: Self only
    'baseUri': ["'self'"],
    
    // Upgrade insecure requests in production
    ...(isProduction && { 'upgradeInsecureRequests': [] })
  };

  // Development-specific relaxations
  if (isDevelopment) {
    directives.scriptSrc.push("'unsafe-eval'"); // For hot reload
    directives.connectSrc.push('ws:', 'wss:'); // For Vite/webpack HMR
  }

  return {
    directives,
    reportOnly,
    reportUri: process.env.CSP_REPORT_URI || undefined
  };
}

/**
 * Create CSP middleware with nonce support
 * 
 * @param {Object} options - Configuration options
 * @returns {Function} Express middleware
 */
function createCSPMiddleware(options = {}) {
  return (req, res, next) => {
    // Generate nonce if not already present
    if (!res.locals.cspNonce) {
      res.locals.cspNonce = generateNonce();
    }

    // Get CSP config with nonce
    const cspConfig = getCSPConfig({
      ...options,
      nonce: res.locals.cspNonce
    });

    // Apply CSP using helmet
    helmet.contentSecurityPolicy(cspConfig)(req, res, next);
  };
}

/**
 * CSP violation reporting endpoint handler
 * 
 * @param {Object} req - Express request
 * @param {Object} res - Express response
 */
function handleCSPViolation(req, res) {
  const violation = req.body;

  console.warn('CSP Violation:', {
    documentUri: violation['document-uri'],
    violatedDirective: violation['violated-directive'],
    blockedUri: violation['blocked-uri'],
    sourceFile: violation['source-file'],
    lineNumber: violation['line-number'],
    columnNumber: violation['column-number'],
    timestamp: new Date().toISOString()
  });

  // In production, could send to monitoring service
  if (process.env.NODE_ENV === 'production') {
    // TODO: Send to monitoring service (e.g., Sentry)
  }

  res.status(204).end();
}

/**
 * Middleware to add security headers beyond CSP
 * 
 * @returns {Function} Express middleware
 */
function additionalSecurityHeaders() {
  return (req, res, next) => {
    // Prevent MIME type sniffing
    res.setHeader('X-Content-Type-Options', 'nosniff');
    
    // Enable XSS protection (legacy browsers)
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    // Prevent clickjacking
    res.setHeader('X-Frame-Options', 'DENY');
    
    // Referrer policy
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    
    // Permissions policy (formerly Feature-Policy)
    res.setHeader('Permissions-Policy', 
      'geolocation=(), microphone=(), camera=(), payment=()'
    );

    next();
  };
}

/**
 * Get recommended CSP for different contexts
 * 
 * @param {string} context - Context (api, frontend, email)
 * @returns {Object} CSP configuration
 */
function getContextualCSP(context) {
  const configs = {
    // API-only endpoints (no scripts needed)
    api: {
      directives: {
        'defaultSrc': ["'none'"],
        'scriptSrc': ["'none'"],
        'styleSrc': ["'none'"],
        'imgSrc': ["'none'"],
        'connectSrc': ["'self'"],
        'frameAncestors': ["'none'"]
      }
    },

    // Frontend application
    frontend: {
      directives: {
        'defaultSrc': ["'self'"],
        'scriptSrc': ["'self'", "'nonce-{NONCE}'"],
        'styleSrc': ["'self'", "'nonce-{NONCE}'"],
        'imgSrc': ["'self'", 'data:', 'https:'],
        'connectSrc': ["'self'", 'https://identitytoolkit.googleapis.com'],
        'frameAncestors': ["'none'"]
      }
    },

    // Email content
    email: {
      directives: {
        'defaultSrc': ["'none'"],
        'scriptSrc': ["'none'"],
        'styleSrc': ["'unsafe-inline'"], // Email clients require inline styles
        'imgSrc': ['*', 'data:'],
        'fontSrc': ["'self'"],
        'frameAncestors': ["'none'"]
      }
    }
  };

  return configs[context] || configs.frontend;
}

/**
 * Validate CSP configuration
 * 
 * @param {Object} config - CSP configuration to validate
 * @returns {Object} Validation result {isValid, errors, warnings}
 */
function validateCSPConfig(config) {
  const errors = [];
  const warnings = [];

  if (!config.directives) {
    errors.push('CSP configuration missing directives');
    return { isValid: false, errors, warnings };
  }

  const { directives } = config;

  // Check for unsafe directives
  if (directives.scriptSrc?.includes("'unsafe-inline'")) {
    warnings.push("scriptSrc allows 'unsafe-inline' - consider using nonces");
  }

  if (directives.scriptSrc?.includes("'unsafe-eval'")) {
    warnings.push("scriptSrc allows 'unsafe-eval' - potential security risk");
  }

  // Check for missing critical directives
  const criticalDirectives = ['defaultSrc', 'scriptSrc', 'objectSrc'];
  for (const directive of criticalDirectives) {
    if (!directives[directive]) {
      warnings.push(`Missing critical directive: ${directive}`);
    }
  }

  // Check for overly permissive directives
  if (directives.defaultSrc?.includes('*')) {
    errors.push("defaultSrc should not use wildcard '*'");
  }

  if (directives.scriptSrc?.includes('*')) {
    errors.push("scriptSrc should not use wildcard '*'");
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

module.exports = {
  generateNonce,
  addNonce,
  getCSPConfig,
  createCSPMiddleware,
  handleCSPViolation,
  additionalSecurityHeaders,
  getContextualCSP,
  validateCSPConfig
};
