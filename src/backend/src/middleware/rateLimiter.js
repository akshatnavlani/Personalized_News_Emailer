/**
 * Rate Limiting Middleware
 * Protects API endpoints from DDoS attacks and abuse
 */

const rateLimit = require('express-rate-limit').default || require('express-rate-limit');

// Environment-aware rate limit configuration
// Use strict limits for unit tests, relaxed limits for E2E tests, production limits otherwise
const isUnitTest = process.env.NODE_ENV === 'test' && !process.env.E2E_TEST;
const isE2ETest = process.env.E2E_TEST === 'true';

/**
 * General API rate limiter
 * Applies to all API routes
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isE2ETest ? 1000 : (isUnitTest ? 100 : 100), // 100 for production/unit, 1000 for E2E
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
  // Skip rate limiting for successful requests
  skipSuccessfulRequests: false,
  // Skip rate limiting for failed requests
  skipFailedRequests: false,
  // Custom key generator (uses IP by default)
  keyGenerator: (req) => {
    return req.ip || req.connection.remoteAddress;
  },
  // Custom handler for rate limit exceeded
  handler: (req, res) => {
    res.status(429).json({
      error: 'Too many requests',
      message: 'You have exceeded the rate limit. Please try again later.',
      retryAfter: req.rateLimit.resetTime
    });
  }
});

/**
 * Strict rate limiter for authentication endpoints
 * Prevents brute force attacks on login/signup
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isE2ETest ? 100 : (isUnitTest ? 5 : 5), // 5 for production/unit, 100 for E2E
  message: {
    error: 'Too many authentication attempts, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false, // Don't skip successful auth attempts
  skipFailedRequests: false,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Too many authentication attempts',
      message: 'Your account has been temporarily locked due to too many failed attempts. Please try again in 15 minutes.',
      retryAfter: req.rateLimit.resetTime
    });
  }
});

/**
 * Email rate limiter
 * Prevents email spam and abuse
 */
const emailLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: isE2ETest ? 100 : (isUnitTest ? 10 : 10), // 10 for production/unit, 100 for E2E
  message: {
    error: 'Too many email requests, please try again later.',
    retryAfter: '1 hour'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: 'Email rate limit exceeded',
      message: 'You have sent too many emails. Please try again later.',
      retryAfter: req.rateLimit.resetTime
    });
  }
});

/**
 * RSS feed rate limiter
 * Prevents excessive RSS feed fetching
 */
const rssLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: isE2ETest ? 200 : (isUnitTest ? 30 : 30), // 30 for production/unit, 200 for E2E
  message: {
    error: 'Too many RSS feed requests, please try again later.',
    retryAfter: '5 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: 'RSS rate limit exceeded',
      message: 'You are fetching RSS feeds too frequently. Please try again later.',
      retryAfter: req.rateLimit.resetTime
    });
  }
});

/**
 * Create a custom rate limiter with specific options
 * @param {Object} options - Rate limiter options
 * @returns {Function} Rate limiter middleware
 */
const createCustomLimiter = (options = {}) => {
  const defaultOptions = {
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false
  };

  return rateLimit({ ...defaultOptions, ...options });
};

module.exports = {
  apiLimiter,
  authLimiter,
  emailLimiter,
  rssLimiter,
  createCustomLimiter
};
