/**
 * Input Validation Middleware
 * Provides validation and sanitization for API requests
 */

const { body, param, query, validationResult } = require('express-validator');

/**
 * Handle validation errors
 * Extracts validation errors and returns formatted response
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(error => ({
      field: error.path || error.param,
      message: error.msg,
      value: error.value
    }));
    
    return res.status(400).json({
      error: 'Validation failed',
      details: formattedErrors
    });
  }
  
  next();
};

/**
 * Sanitize input to prevent XSS attacks
 * Removes HTML tags and dangerous characters
 */
const sanitizeString = (value) => {
  if (typeof value !== 'string') return value;
  
  // Remove HTML tags
  let sanitized = value.replace(/<[^>]*>/g, '');
  
  // Remove script tags and their content
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  
  // Remove event handlers
  sanitized = sanitized.replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');
  
  // Remove javascript: protocol
  sanitized = sanitized.replace(/javascript:/gi, '');
  
  return sanitized.trim();
};

/**
 * User preference validation rules
 */
const validateUserPreferences = [
  body('categories').optional().isArray().withMessage('Categories must be an array'),
  body('categories.*').optional().isString().trim().escape()
    .isIn(['technology', 'business', 'sports', 'entertainment', 'health', 'science', 'politics'])
    .withMessage('Invalid category'),
  
  body('keywords').optional().isArray().withMessage('Keywords must be an array'),
  body('keywords.*').optional().isString().trim().customSanitizer(sanitizeString)
    .isLength({ min: 2, max: 50 }).withMessage('Keywords must be 2-50 characters'),
  
  body('emailFrequency').optional().isString().trim()
    .isIn(['daily', 'weekly', 'monthly']).withMessage('Invalid email frequency'),
  
  body('maxArticles').optional().isInt({ min: 1, max: 50 })
    .withMessage('Max articles must be between 1 and 50'),
  
  body('language').optional().isString().trim()
    .isIn(['en', 'es', 'fr', 'de', 'it', 'pt']).withMessage('Invalid language'),
  
  handleValidationErrors
];

/**
 * Email validation rules
 */
const validateEmail = [
  body('to').isEmail().normalizeEmail().withMessage('Invalid email address'),
  body('subject').isString().trim().customSanitizer(sanitizeString)
    .isLength({ min: 1, max: 200 }).withMessage('Subject must be 1-200 characters'),
  body('articleCount').optional().isInt({ min: 1, max: 50 })
    .withMessage('Article count must be between 1 and 50'),
  handleValidationErrors
];

/**
 * RSS feed URL validation rules
 */
const validateRssFeed = [
  body('url').isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Invalid RSS feed URL'),
  body('category').optional().isString().trim().escape()
    .isIn(['technology', 'business', 'sports', 'entertainment', 'health', 'science', 'politics'])
    .withMessage('Invalid category'),
  handleValidationErrors
];

/**
 * User ID parameter validation
 */
const validateUserId = [
  param('userId').isString().trim().escape()
    .isLength({ min: 1, max: 128 }).withMessage('Invalid user ID'),
  handleValidationErrors
];

/**
 * Query parameter validation for pagination
 */
const validatePagination = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  handleValidationErrors
];

/**
 * Article ID validation
 */
const validateArticleId = [
  param('articleId').isString().trim().escape()
    .isLength({ min: 1, max: 128 }).withMessage('Invalid article ID'),
  handleValidationErrors
];

/**
 * Search query validation
 */
const validateSearch = [
  query('q').isString().trim().customSanitizer(sanitizeString)
    .isLength({ min: 2, max: 100 }).withMessage('Search query must be 2-100 characters'),
  query('category').optional().isString().trim().escape()
    .isIn(['technology', 'business', 'sports', 'entertainment', 'health', 'science', 'politics'])
    .withMessage('Invalid category'),
  handleValidationErrors
];

/**
 * Date range validation
 */
const validateDateRange = [
  query('startDate').optional().isISO8601().toDate().withMessage('Invalid start date'),
  query('endDate').optional().isISO8601().toDate().withMessage('Invalid end date'),
  handleValidationErrors
];

/**
 * Authentication validation rules
 */
const validateAuth = [
  body('email').isEmail().normalizeEmail().withMessage('Invalid email address'),
  body('password').isString().isLength({ min: 8, max: 128 })
    .withMessage('Password must be 8-128 characters'),
  handleValidationErrors
];

/**
 * Generic body sanitization middleware
 * Sanitizes all string values in request body
 */
const sanitizeBody = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    Object.keys(req.body).forEach(key => {
      if (typeof req.body[key] === 'string') {
        req.body[key] = sanitizeString(req.body[key]);
      }
    });
  }
  next();
};

/**
 * Content-Type validation middleware
 * Ensures request has proper Content-Type header
 */
const validateContentType = (req, res, next) => {
  if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
    const contentType = req.get('Content-Type');
    
    if (!contentType || !contentType.includes('application/json')) {
      return res.status(415).json({
        error: 'Unsupported Media Type',
        message: 'Content-Type must be application/json'
      });
    }
  }
  
  next();
};

/**
 * Request size validation middleware
 * Prevents large payloads
 */
const validateRequestSize = (maxSize = 1048576) => { // 1MB default
  return (req, res, next) => {
    const contentLength = req.get('Content-Length');
    
    if (contentLength && parseInt(contentLength) > maxSize) {
      return res.status(413).json({
        error: 'Payload Too Large',
        message: `Request body must be less than ${maxSize / 1024 / 1024}MB`
      });
    }
    
    next();
  };
};

module.exports = {
  handleValidationErrors,
  validateUserPreferences,
  validateEmail,
  validateRssFeed,
  validateUserId,
  validatePagination,
  validateArticleId,
  validateSearch,
  validateDateRange,
  validateAuth,
  sanitizeBody,
  validateContentType,
  validateRequestSize
};
