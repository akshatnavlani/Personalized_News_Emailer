/**
 * XSS Sanitization Middleware
 * 
 * Automatically sanitizes incoming request data to prevent XSS attacks.
 * Applies different sanitization levels based on field configuration.
 * 
 * Features:
 * - Automatic body sanitization
 * - Query parameter sanitization
 * - Route-specific sanitization rules
 * - Nested object sanitization
 * - Array sanitization
 * 
 * SM-19 Checkpoint 2: Enhanced XSS Protection
 */

const { xssSanitizationService, SANITIZATION_LEVELS } = require('../services/xssSanitizationService');

/**
 * Field-specific sanitization configuration
 * Maps field names to sanitization levels
 */
const FIELD_SANITIZATION_CONFIG = {
  // User profile fields
  displayName: SANITIZATION_LEVELS.MODERATE,
  name: SANITIZATION_LEVELS.MODERATE,
  bio: SANITIZATION_LEVELS.MODERATE,
  
  // Email fields
  emailSubject: SANITIZATION_LEVELS.STRICT,
  emailBody: SANITIZATION_LEVELS.EMAIL,
  
  // News/content fields
  title: SANITIZATION_LEVELS.STRICT,
  description: SANITIZATION_LEVELS.MODERATE,
  content: SANITIZATION_LEVELS.PERMISSIVE,
  
  // Comment fields
  comment: SANITIZATION_LEVELS.MODERATE,
  message: SANITIZATION_LEVELS.MODERATE,
  
  // Search/filter fields
  search: SANITIZATION_LEVELS.STRICT,
  query: SANITIZATION_LEVELS.STRICT,
  filter: SANITIZATION_LEVELS.STRICT,
  
  // Category/keyword fields
  category: SANITIZATION_LEVELS.STRICT,
  keyword: SANITIZATION_LEVELS.STRICT,
  keywords: SANITIZATION_LEVELS.STRICT
};

/**
 * Routes that should skip sanitization (API keys, tokens, etc.)
 */
const SKIP_SANITIZATION_ROUTES = [
  '/api/auth/login',
  '/api/auth/refresh-token'
];

/**
 * Fields that should never be sanitized (passwords, tokens, IDs)
 */
const PROTECTED_FIELDS = [
  'password',
  'passwordConfirm',
  'currentPassword',
  'newPassword',
  'token',
  'refreshToken',
  'apiKey',
  'secretKey',
  'uid',
  'userId',
  'id'
];

/**
 * Sanitize request body middleware
 * 
 * @param {Object} options - Middleware options
 * @param {string} options.defaultLevel - Default sanitization level
 * @param {Object} options.fieldConfig - Field-specific sanitization config
 * @param {boolean} options.sanitizeQuery - Whether to sanitize query params
 * @returns {Function} Express middleware
 */
function sanitizeRequest(options = {}) {
  const {
    defaultLevel = SANITIZATION_LEVELS.MODERATE,
    fieldConfig = FIELD_SANITIZATION_CONFIG,
    sanitizeQuery = true
  } = options;

  return (req, res, next) => {
    // Skip sanitization for certain routes
    if (SKIP_SANITIZATION_ROUTES.some(route => req.path.startsWith(route))) {
      return next();
    }

    try {
      // Sanitize request body
      if (req.body && typeof req.body === 'object') {
        req.body = sanitizeObject(req.body, fieldConfig, defaultLevel);
      }

      // Sanitize query parameters
      if (sanitizeQuery && req.query && typeof req.query === 'object') {
        req.query = sanitizeObject(req.query, fieldConfig, SANITIZATION_LEVELS.STRICT);
      }

      // Add sanitization info to request
      req.xssSanitized = true;
      req.xssSanitizationTime = Date.now();

      next();
    } catch (error) {
      console.error('XSS sanitization error:', error);
      next(); // Continue even if sanitization fails
    }
  };
}

/**
 * Sanitize object recursively
 * 
 * @param {Object} obj - Object to sanitize
 * @param {Object} fieldConfig - Field configuration
 * @param {string} defaultLevel - Default sanitization level
 * @returns {Object} Sanitized object
 */
function sanitizeObject(obj, fieldConfig, defaultLevel) {
  if (!obj || typeof obj !== 'object') {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeValue(item, fieldConfig, defaultLevel));
  }

  const sanitized = {};

  for (const [key, value] of Object.entries(obj)) {
    // Skip protected fields
    if (PROTECTED_FIELDS.includes(key)) {
      sanitized[key] = value;
      continue;
    }

    sanitized[key] = sanitizeValue(value, fieldConfig, defaultLevel, key);
  }

  return sanitized;
}

/**
 * Sanitize individual value
 * 
 * @param {*} value - Value to sanitize
 * @param {Object} fieldConfig - Field configuration
 * @param {string} defaultLevel - Default sanitization level
 * @param {string} fieldName - Field name for config lookup
 * @returns {*} Sanitized value
 */
function sanitizeValue(value, fieldConfig, defaultLevel, fieldName = '') {
  if (value === null || value === undefined) {
    return value;
  }

  // Handle strings
  if (typeof value === 'string') {
    const level = fieldConfig[fieldName] || defaultLevel;
    return xssSanitizationService.sanitizeHTML(value, level);
  }

  // Handle arrays
  if (Array.isArray(value)) {
    return value.map(item => sanitizeValue(item, fieldConfig, defaultLevel));
  }

  // Handle nested objects
  if (typeof value === 'object') {
    return sanitizeObject(value, fieldConfig, defaultLevel);
  }

  // Return other types as-is (numbers, booleans, etc.)
  return value;
}

/**
 * Validate request for XSS threats
 * 
 * Checks if request contains dangerous content and logs threats
 * 
 * @returns {Function} Express middleware
 */
function validateXSS() {
  return (req, res, next) => {
    const threats = [];

    // Check body for threats
    if (req.body) {
      const bodyThreats = findThreats(req.body);
      threats.push(...bodyThreats);
    }

    // Check query for threats
    if (req.query) {
      const queryThreats = findThreats(req.query);
      threats.push(...queryThreats);
    }

    if (threats.length > 0) {
      console.warn('XSS threats detected:', {
        path: req.path,
        method: req.method,
        threats: threats.slice(0, 5), // Log first 5 threats
        ip: req.ip,
        userAgent: req.get('user-agent')
      });

      // Add threat info to request
      req.xssThreats = threats;
    }

    next();
  };
}

/**
 * Find XSS threats in object
 * 
 * @param {Object} obj - Object to check
 * @param {string} path - Current path in object
 * @returns {Array} Array of threats found
 */
function findThreats(obj, path = '') {
  const threats = [];

  if (!obj || typeof obj !== 'object') {
    return threats;
  }

  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      threats.push(...findThreats(item, `${path}[${index}]`));
    });
    return threats;
  }

  for (const [key, value] of Object.entries(obj)) {
    const currentPath = path ? `${path}.${key}` : key;

    if (typeof value === 'string') {
      const validation = xssSanitizationService.validateContent(value);
      if (!validation.isSafe) {
        threats.push({
          field: currentPath,
          threats: validation.threats
        });
      }
    } else if (typeof value === 'object') {
      threats.push(...findThreats(value, currentPath));
    }
  }

  return threats;
}

/**
 * Sanitize response data middleware
 * 
 * Ensures all outgoing data is sanitized
 * 
 * @param {Object} options - Middleware options
 * @returns {Function} Express middleware
 */
function sanitizeResponse(options = {}) {
  const { level = SANITIZATION_LEVELS.MODERATE } = options;

  return (req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = function(data) {
      // Skip sanitization for error responses with stack traces
      if (data && data.error && !data.stack) {
        // Sanitize error messages
        if (data.error.message) {
          data.error.message = xssSanitizationService.sanitizeHTML(
            data.error.message,
            SANITIZATION_LEVELS.STRICT
          );
        }
      }

      // Sanitize success responses with data
      if (data && data.data && typeof data.data === 'object') {
        data.data = sanitizeObject(data.data, FIELD_SANITIZATION_CONFIG, level);
      }

      return originalJson(data);
    };

    next();
  };
}

module.exports = {
  sanitizeRequest,
  validateXSS,
  sanitizeResponse,
  FIELD_SANITIZATION_CONFIG,
  PROTECTED_FIELDS
};
