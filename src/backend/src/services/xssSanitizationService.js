/**
 * Enhanced XSS Sanitization Service
 * 
 * Provides comprehensive protection against Cross-Site Scripting (XSS) attacks
 * using DOMPurify with custom configurations for different contexts.
 * 
 * Features:
 * - HTML sanitization with multiple security levels
 * - Attribute sanitization for user input
 * - URL validation and sanitization
 * - Rich text editor content sanitization
 * - Email content sanitization
 * - Custom tag and attribute whitelisting
 * 
 * SM-19 Checkpoint 2: Enhanced XSS Protection
 */

const sanitizeHtml = require('sanitize-html');

/**
 * Sanitization levels for different contexts
 */
const SANITIZATION_LEVELS = {
  STRICT: 'strict',       // No HTML allowed, strips all tags
  MODERATE: 'moderate',   // Basic text formatting allowed (b, i, em, strong, p, br)
  PERMISSIVE: 'permissive', // Rich text allowed (headings, lists, links)
  EMAIL: 'email'          // Email-safe HTML (limited styling, no scripts)
};

/**
 * Allowed tags for different sanitization levels
 */
const ALLOWED_TAGS = {
  strict: [],
  moderate: ['b', 'i', 'em', 'strong', 'p', 'br'],
  permissive: [
    'b', 'i', 'em', 'strong', 'p', 'br', 'ul', 'ol', 'li',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'a', 'blockquote', 'code', 'pre'
  ],
  email: [
    'b', 'i', 'em', 'strong', 'p', 'br', 'ul', 'ol', 'li',
    'h1', 'h2', 'h3', 'h4', 'span', 'div', 'a', 'img', 'table', 'tr', 'td', 'th'
  ]
};

/**
 * Allowed attributes for different sanitization levels
 */
const ALLOWED_ATTRIBUTES = {
  strict: [],
  moderate: [],
  permissive: {
    'a': ['href', 'title', 'target'],
    '*': ['class']
  },
  email: {
    'a': ['href', 'title', 'target', 'style'],
    'img': ['src', 'alt', 'width', 'height', 'style'],
    'span': ['style', 'class'],
    'div': ['style', 'class'],
    'table': ['style', 'class', 'cellpadding', 'cellspacing'],
    'td': ['style', 'class'],
    'th': ['style', 'class'],
    '*': ['style', 'class']
  }
};

/**
 * Allowed URI schemes for href and src attributes
 */
const ALLOWED_URI_SCHEMES = ['http', 'https', 'mailto', 'tel'];

/**
 * Dangerous patterns to detect in sanitized output
 */
const DANGEROUS_PATTERNS = [
  /<script/i,
  /javascript:/i,
  /onerror=/i,
  /onload=/i,
  /onclick=/i,
  /onmouseover=/i,
  /eval\(/i,
  /<iframe/i,
  /<object/i,
  /<embed/i,
  /vbscript:/i,
  /data:text\/html/i
];

class XSSSanitizationService {
  constructor() {
    this.stats = {
      totalSanitizations: 0,
      threatsBlocked: 0,
      lastThreatTime: null
    };
  }

  /**
   * Sanitize HTML content with specified security level
   * 
   * @param {string} input - HTML content to sanitize
   * @param {string} level - Sanitization level (strict, moderate, permissive, email)
   * @param {Object} options - Additional sanitization options
   * @returns {string} Sanitized HTML
   */
  sanitizeHTML(input, level = SANITIZATION_LEVELS.MODERATE, options = {}) {
    if (!input || typeof input !== 'string') {
      return '';
    }

    this.stats.totalSanitizations++;

    // Get configuration for sanitization level
    const config = this._getConfigForLevel(level);
    
    // Merge with custom options
    const finalConfig = { ...config, ...options };

    // Sanitize with sanitize-html
    const sanitized = sanitizeHtml(input, finalConfig);

    // Detect if threats were blocked
    if (sanitized !== input) {
      const hadDangerousContent = this._detectDangerousPatterns(input);
      if (hadDangerousContent) {
        this.stats.threatsBlocked++;
        this.stats.lastThreatTime = new Date().toISOString();
      }
    }

    return sanitized;
  }

  /**
   * Sanitize plain text input (strips all HTML)
   * 
   * @param {string} input - Text to sanitize
   * @returns {string} Plain text without HTML
   */
  sanitizeText(input) {
    return this.sanitizeHTML(input, SANITIZATION_LEVELS.STRICT);
  }

  /**
   * Sanitize user input for storage (moderate level)
   * 
   * @param {string} input - User input to sanitize
   * @returns {string} Sanitized user input
   */
  sanitizeUserInput(input) {
    return this.sanitizeHTML(input, SANITIZATION_LEVELS.MODERATE);
  }

  /**
   * Sanitize rich text content (permissive level)
   * 
   * @param {string} input - Rich text to sanitize
   * @returns {string} Sanitized rich text
   */
  sanitizeRichText(input) {
    return this.sanitizeHTML(input, SANITIZATION_LEVELS.PERMISSIVE);
  }

  /**
   * Sanitize email content (email level)
   * 
   * @param {string} input - Email HTML to sanitize
   * @returns {string} Sanitized email HTML
   */
  sanitizeEmail(input) {
    return this.sanitizeHTML(input, SANITIZATION_LEVELS.EMAIL);
  }

  /**
   * Sanitize URL to prevent javascript: and data: URIs
   * 
   * @param {string} url - URL to sanitize
   * @returns {string|null} Sanitized URL or null if invalid
   */
  sanitizeURL(url) {
    if (!url || typeof url !== 'string') {
      return null;
    }

    // Remove whitespace and control characters
    // eslint-disable-next-line no-control-regex
    const cleaned = url.trim().replace(/[\x00-\x1F\x7F]/g, '');

    // Check for dangerous protocols in the URL string itself
    if (/javascript:/i.test(cleaned) || /data:/i.test(cleaned) || /vbscript:/i.test(cleaned)) {
      return null;
    }

    // Block protocol-relative URLs that contain dangerous content
    if (cleaned.startsWith('//') && /javascript:|vbscript:|data:/i.test(cleaned)) {
      return null;
    }

    try {
      const urlObj = new URL(cleaned, 'https://example.com');
      
      // Check if scheme is allowed
      if (!ALLOWED_URI_SCHEMES.includes(urlObj.protocol.replace(':', ''))) {
        return null;
      }

      return cleaned;
    } catch {
      // If URL parsing fails, check if it's a relative URL
      if (cleaned.startsWith('/') && !cleaned.startsWith('//')) {
        return cleaned;
      }
      return null;
    }
  }

  /**
   * Sanitize multiple fields in an object
   * 
   * @param {Object} obj - Object with fields to sanitize
   * @param {Object} fieldConfig - Configuration for each field {field: level}
   * @returns {Object} Object with sanitized fields
   */
  sanitizeObject(obj, fieldConfig) {
    if (!obj || typeof obj !== 'object') {
      return {};
    }

    const sanitized = JSON.parse(JSON.stringify(obj)); // Deep clone

    // Recursively sanitize all string values based on field names
    const sanitizeRecursive = (current, path = '') => {
      for (const [key, value] of Object.entries(current)) {
        const fieldPath = path ? `${path}.${key}` : key;
        
        if (typeof value === 'string' && fieldConfig[key]) {
          // Field name matches config
          current[key] = this.sanitizeHTML(value, fieldConfig[key]);
        } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          // Recursively sanitize nested objects
          sanitizeRecursive(value, fieldPath);
        }
      }
    };

    sanitizeRecursive(sanitized);
    return sanitized;
  }

  /**
   * Sanitize array of strings
   * 
   * @param {Array} arr - Array of strings to sanitize
   * @param {string} level - Sanitization level
   * @returns {Array} Array with sanitized strings
   */
  sanitizeArray(arr, level = SANITIZATION_LEVELS.MODERATE) {
    if (!Array.isArray(arr)) {
      return [];
    }

    return arr.map(item => {
      if (typeof item === 'string') {
        return this.sanitizeHTML(item, level);
      }
      return item;
    });
  }

  /**
   * Validate if content is safe (already sanitized or contains no threats)
   * 
   * @param {string} content - Content to validate
   * @returns {Object} Validation result {isSafe, threats}
   */
  validateContent(content) {
    if (!content || typeof content !== 'string') {
      return { isSafe: true, threats: [] };
    }

    const threats = [];

    // Check for dangerous patterns
    for (const pattern of DANGEROUS_PATTERNS) {
      if (pattern.test(content)) {
        threats.push(pattern.source);
      }
    }

    // Check for dangerous attributes
    const dangerousAttrs = ['onerror', 'onload', 'onclick', 'onmouseover', 'onmouseout'];
    for (const attr of dangerousAttrs) {
      if (content.toLowerCase().includes(attr)) {
        threats.push(`Dangerous attribute: ${attr}`);
      }
    }

    return {
      isSafe: threats.length === 0,
      threats
    };
  }

  /**
   * Get sanitization statistics
   * 
   * @returns {Object} Statistics about sanitization operations
   */
  getStats() {
    return {
      ...this.stats,
      uptime: process.uptime()
    };
  }

  /**
   * Reset sanitization statistics
   */
  resetStats() {
    this.stats = {
      totalSanitizations: 0,
      threatsBlocked: 0,
      lastThreatTime: null
    };
  }

  /**
   * Get configuration for sanitization level
   * 
   * @private
   * @param {string} level - Sanitization level
   * @returns {Object} sanitize-html configuration
   */
  _getConfigForLevel(level) {
    const allowedTags = ALLOWED_TAGS[level] || ALLOWED_TAGS[SANITIZATION_LEVELS.MODERATE];
    const allowedAttrs = ALLOWED_ATTRIBUTES[level] || ALLOWED_ATTRIBUTES[SANITIZATION_LEVELS.MODERATE];

    const config = {
      allowedTags: allowedTags,
      allowedAttributes: allowedAttrs,
      allowedSchemes: ALLOWED_URI_SCHEMES,
      allowedSchemesByTag: {},
      selfClosing: ['br', 'img', 'hr'],
      allowProtocolRelative: false
    };

    // For strict level, strip all tags
    if (level === SANITIZATION_LEVELS.STRICT) {
      config.allowedTags = [];
      config.allowedAttributes = {};
    }

    return config;
  }

  /**
   * Detect dangerous patterns in content
   * 
   * @private
   * @param {string} content - Content to check
   * @returns {boolean} True if dangerous patterns found
   */
  _detectDangerousPatterns(content) {
    return DANGEROUS_PATTERNS.some(pattern => pattern.test(content));
  }
}

// Export singleton instance
const xssSanitizationService = new XSSSanitizationService();

module.exports = {
  xssSanitizationService,
  SANITIZATION_LEVELS,
  XSSSanitizationService // Export class for testing
};
