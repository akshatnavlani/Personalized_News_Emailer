/**
 * Security Middleware
 * Configures Helmet.js security headers and additional security measures
 */

const helmet = require('helmet');

/**
 * Base Helmet configuration
 * Provides essential security headers for all environments
 */
const helmetConfig = helmet({
  // Content Security Policy
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"], // Allow inline scripts for Vite dev
      styleSrc: ["'self'", "'unsafe-inline'"], // Allow inline styles
      imgSrc: ["'self'", 'data:', 'https:', 'http:'], // Allow images from any HTTPS source
      connectSrc: ["'self'", 'https://identitytoolkit.googleapis.com', 'https://firestore.googleapis.com', 'https://*.firebaseio.com'],
      fontSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
      upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null
    }
  },
  
  // Cross-Origin-Embedder-Policy
  crossOriginEmbedderPolicy: false, // Disabled for Firebase compatibility
  
  // Cross-Origin-Opener-Policy
  crossOriginOpenerPolicy: { policy: 'same-origin' },
  
  // Cross-Origin-Resource-Policy
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allow Firebase resources
  
  // DNS Prefetch Control
  dnsPrefetchControl: { allow: false },
  
  // Expect-CT (deprecated but included for older browsers)
  expectCt: {
    maxAge: 86400,
    enforce: true
  },
  
  // Frameguard (X-Frame-Options)
  frameguard: { action: 'deny' },
  
  // Hide Powered By
  hidePoweredBy: true,
  
  // HSTS (HTTP Strict Transport Security)
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true
  },
  
  // IE No Open
  ieNoOpen: true,
  
  // No Sniff (X-Content-Type-Options)
  noSniff: true,
  
  // Origin Agent Cluster
  originAgentCluster: true,
  
  // Permitted Cross Domain Policies
  permittedCrossDomainPolicies: { permittedPolicies: 'none' },
  
  // Referrer Policy
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  
  // XSS Filter (X-XSS-Protection)
  xssFilter: true
});

/**
 * Development Helmet configuration
 * More permissive CSP for local development
 */
const helmetDevConfig = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"], // Allow eval for dev tools
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:', 'http:'],
      connectSrc: ["'self'", 'ws:', 'wss:', 'https:', 'http:'], // Allow WebSocket for HMR
      fontSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"]
    }
  },
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: { policy: 'same-origin' },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  dnsPrefetchControl: { allow: false },
  frameguard: { action: 'deny' },
  hidePoweredBy: true,
  hsts: false, // Disable HSTS in development
  ieNoOpen: true,
  noSniff: true,
  originAgentCluster: true,
  permittedCrossDomainPolicies: { permittedPolicies: 'none' },
  referrerPolicy: { policy: 'no-referrer' },
  xssFilter: true
});

/**
 * Get appropriate Helmet configuration based on environment
 * @returns {Function} Helmet middleware
 */
const getHelmetMiddleware = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  return isProduction ? helmetConfig : helmetDevConfig;
};

/**
 * Additional security headers middleware
 * Adds custom headers not covered by Helmet
 */
const additionalSecurityHeaders = (req, res, next) => {
  // Permissions Policy (formerly Feature Policy)
  res.setHeader(
    'Permissions-Policy',
    'geolocation=(), microphone=(), camera=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()'
  );
  
  // Clear-Site-Data (for logout endpoints)
  if (req.path === '/api/auth/logout') {
    res.setHeader('Clear-Site-Data', '"cache", "cookies", "storage"');
  }
  
  // X-Content-Type-Options (additional layer)
  res.setHeader('X-Content-Type-Options', 'nosniff');
  
  // X-Permitted-Cross-Domain-Policies
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  
  next();
};

/**
 * Security logging middleware
 * Logs security-relevant events
 */
const securityLogger = (req, res, next) => {
  const securityEvents = [];
  
  // Log authentication attempts
  if (req.path.includes('/auth/')) {
    securityEvents.push('auth-attempt');
  }
  
  // Log admin access
  if (req.path.includes('/admin/')) {
    securityEvents.push('admin-access');
  }
  
  // Log suspicious patterns
  if (req.get('User-Agent')?.includes('bot') || req.get('User-Agent')?.includes('crawler')) {
    securityEvents.push('bot-access');
  }
  
  // Attach security events to request for downstream logging
  req.securityEvents = securityEvents;
  
  next();
};

module.exports = {
  helmetConfig,
  helmetDevConfig,
  getHelmetMiddleware,
  additionalSecurityHeaders,
  securityLogger
};
