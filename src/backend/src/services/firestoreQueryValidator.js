/**
 * Firestore Query Validator Service
 * 
 * Prevents NoSQL injection attacks in Firestore queries by validating
 * query parameters, operators, and field paths.
 * 
 * Features:
 * - Query operator validation (prevents injection via operators)
 * - Field path validation (prevents path traversal)
 * - Value sanitization (prevents malicious data types)
 * - Collection name validation
 * - Query complexity limits (prevents DoS)
 * 
 * SM-19 Checkpoint 3: NoSQL Injection Protection
 */

/**
 * Allowed Firestore query operators
 */
const ALLOWED_OPERATORS = [
  '==', '!=', '<', '<=', '>', '>=',
  'array-contains', 'array-contains-any',
  'in', 'not-in'
];

/**
 * Allowed Firestore collection names in this application
 */
const ALLOWED_COLLECTIONS = [
  'users',
  'preferences',
  'subscriptions',
  'emailLogs',
  'auditLogs'
];

/**
 * Maximum query complexity to prevent DoS
 */
const MAX_QUERY_CONSTRAINTS = 10;
const MAX_IN_ARRAY_SIZE = 30;
const MAX_ARRAY_CONTAINS_ANY_SIZE = 10;
const MAX_FIELD_PATH_DEPTH = 5;

/**
 * Dangerous field patterns that should never be queried directly
 */
const DANGEROUS_FIELD_PATTERNS = [
  /password/i,
  /secret/i,
  /token/i,
  /apikey/i,
  /private/i,
  /__/,  // Firestore internal fields
  /[$]/,  // Potential injection
  /\.\./,  // Path traversal
  /\\/   // Escape sequences
];

class FirestoreQueryValidator {
  constructor() {
    this.stats = {
      totalValidations: 0,
      rejectedQueries: 0,
      lastRejectionTime: null,
      rejectionReasons: {}
    };
  }

  /**
   * Validate a complete Firestore query
   * 
   * @param {Object} query - Query object to validate
   * @param {string} query.collection - Collection name
   * @param {Array} query.constraints - Array of query constraints
   * @param {Object} query.options - Query options (limit, orderBy)
   * @returns {Object} Validation result {isValid, errors, sanitized}
   */
  validateQuery(query) {
    this.stats.totalValidations++;
    const errors = [];

    if (!query || typeof query !== 'object') {
      this._recordRejection('invalid_query_format');
      return {
        isValid: false,
        errors: ['Query must be an object'],
        sanitized: null
      };
    }

    // Validate collection name
    const collectionValidation = this.validateCollectionName(query.collection);
    if (!collectionValidation.isValid) {
      errors.push(...collectionValidation.errors);
    }

    // Validate constraints
    if (query.constraints) {
      if (!Array.isArray(query.constraints)) {
        errors.push('Query constraints must be an array');
      } else if (query.constraints.length > MAX_QUERY_CONSTRAINTS) {
        errors.push(`Too many query constraints (max ${MAX_QUERY_CONSTRAINTS})`);
      } else {
        const constraintsValidation = this.validateConstraints(query.constraints);
        if (!constraintsValidation.isValid) {
          errors.push(...constraintsValidation.errors);
        }
      }
    }

    // Validate options
    if (query.options) {
      const optionsValidation = this.validateQueryOptions(query.options);
      if (!optionsValidation.isValid) {
        errors.push(...optionsValidation.errors);
      }
    }

    const isValid = errors.length === 0;
    
    if (!isValid) {
      this._recordRejection('validation_failed');
    }

    return {
      isValid,
      errors,
      sanitized: isValid ? this._sanitizeQuery(query) : null
    };
  }

  /**
   * Validate collection name
   * 
   * @param {string} collection - Collection name to validate
   * @returns {Object} Validation result
   */
  validateCollectionName(collection) {
    const errors = [];

    if (!collection || typeof collection !== 'string') {
      errors.push('Collection name must be a non-empty string');
      return { isValid: false, errors };
    }

    // Check if collection is in allowed list
    if (!ALLOWED_COLLECTIONS.includes(collection)) {
      errors.push(`Collection '${collection}' is not allowed`);
    }

    // Check for dangerous patterns
    if (/[^a-zA-Z0-9_-]/.test(collection)) {
      errors.push('Collection name contains invalid characters');
    }

    if (collection.length > 100) {
      errors.push('Collection name is too long');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate query constraints array
   * 
   * @param {Array} constraints - Array of constraint objects
   * @returns {Object} Validation result
   */
  validateConstraints(constraints) {
    const errors = [];

    for (let i = 0; i < constraints.length; i++) {
      const constraint = constraints[i];
      
      if (!constraint || typeof constraint !== 'object') {
        errors.push(`Constraint ${i} must be an object`);
        continue;
      }

      // Validate field path
      const fieldValidation = this.validateFieldPath(constraint.field);
      if (!fieldValidation.isValid) {
        errors.push(`Constraint ${i}: ${fieldValidation.errors.join(', ')}`);
      }

      // Validate operator
      const operatorValidation = this.validateOperator(constraint.operator);
      if (!operatorValidation.isValid) {
        errors.push(`Constraint ${i}: ${operatorValidation.errors.join(', ')}`);
      }

      // Validate value
      const valueValidation = this.validateValue(
        constraint.value,
        constraint.operator
      );
      if (!valueValidation.isValid) {
        errors.push(`Constraint ${i}: ${valueValidation.errors.join(', ')}`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate field path
   * 
   * @param {string} fieldPath - Field path to validate
   * @returns {Object} Validation result
   */
  validateFieldPath(fieldPath) {
    const errors = [];

    if (!fieldPath || typeof fieldPath !== 'string') {
      errors.push('Field path must be a non-empty string');
      return { isValid: false, errors };
    }

    // Check field path depth
    const pathParts = fieldPath.split('.');
    if (pathParts.length > MAX_FIELD_PATH_DEPTH) {
      errors.push(`Field path too deep (max ${MAX_FIELD_PATH_DEPTH} levels)`);
    }

    // Check for dangerous patterns
    for (const pattern of DANGEROUS_FIELD_PATTERNS) {
      if (pattern.test(fieldPath)) {
        errors.push(`Field path contains dangerous pattern: ${fieldPath}`);
        break;
      }
    }

    // Validate each path segment
    for (const part of pathParts) {
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(part)) {
        errors.push(`Invalid field path segment: ${part}`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate query operator
   * 
   * @param {string} operator - Operator to validate
   * @returns {Object} Validation result
   */
  validateOperator(operator) {
    const errors = [];

    if (!operator || typeof operator !== 'string') {
      errors.push('Operator must be a non-empty string');
      return { isValid: false, errors };
    }

    if (!ALLOWED_OPERATORS.includes(operator)) {
      errors.push(`Invalid operator: ${operator}`);
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate query value
   * 
   * @param {*} value - Value to validate
   * @param {string} operator - Operator being used
   * @returns {Object} Validation result
   */
  validateValue(value, operator) {
    const errors = [];

    // Check for undefined (null is allowed)
    if (value === undefined) {
      errors.push('Query value cannot be undefined');
      return { isValid: false, errors };
    }

    // Validate array operators
    if (operator === 'in' || operator === 'not-in') {
      if (!Array.isArray(value)) {
        errors.push(`Value for '${operator}' must be an array`);
      } else if (value.length === 0) {
        errors.push(`Value array for '${operator}' cannot be empty`);
      } else if (value.length > MAX_IN_ARRAY_SIZE) {
        errors.push(`Value array for '${operator}' too large (max ${MAX_IN_ARRAY_SIZE})`);
      }
    }

    if (operator === 'array-contains-any') {
      if (!Array.isArray(value)) {
        errors.push(`Value for '${operator}' must be an array`);
      } else if (value.length > MAX_ARRAY_CONTAINS_ANY_SIZE) {
        errors.push(`Value array too large (max ${MAX_ARRAY_CONTAINS_ANY_SIZE})`);
      }
    }

    // Prevent injection via objects with special properties
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      const dangerousKeys = Object.keys(value).filter(key => 
        key.startsWith('$') || key.startsWith('__')
      );
      
      if (dangerousKeys.length > 0) {
        errors.push(`Value contains dangerous keys: ${dangerousKeys.join(', ')}`);
      }
    }

    // Validate primitive types
    const allowedTypes = ['string', 'number', 'boolean', 'object'];
    const valueType = value === null ? 'object' : typeof value;
    
    if (!allowedTypes.includes(valueType)) {
      errors.push(`Invalid value type: ${valueType}`);
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate query options (limit, orderBy, etc.)
   * 
   * @param {Object} options - Query options
   * @returns {Object} Validation result
   */
  validateQueryOptions(options) {
    const errors = [];

    if (typeof options !== 'object' || options === null) {
      errors.push('Query options must be an object');
      return { isValid: false, errors };
    }

    // Validate limit
    if (options.limit !== undefined) {
      if (!Number.isInteger(options.limit) || options.limit < 1) {
        errors.push('Limit must be a positive integer');
      } else if (options.limit > 1000) {
        errors.push('Limit too large (max 1000)');
      }
    }

    // Validate orderBy
    if (options.orderBy) {
      if (!Array.isArray(options.orderBy)) {
        errors.push('orderBy must be an array');
      } else {
        for (const order of options.orderBy) {
          if (!order.field || typeof order.field !== 'string') {
            errors.push('orderBy field must be a string');
          }
          
          if (order.direction && !['asc', 'desc'].includes(order.direction)) {
            errors.push(`Invalid orderBy direction: ${order.direction}`);
          }

          // Validate field path
          const fieldValidation = this.validateFieldPath(order.field);
          if (!fieldValidation.isValid) {
            errors.push(`orderBy: ${fieldValidation.errors.join(', ')}`);
          }
        }
      }
    }

    // Validate startAt/startAfter/endAt/endBefore
    const cursorOptions = ['startAt', 'startAfter', 'endAt', 'endBefore'];
    for (const cursor of cursorOptions) {
      if (options[cursor] !== undefined) {
        if (!Array.isArray(options[cursor])) {
          errors.push(`${cursor} must be an array`);
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Sanitize a validated query
   * 
   * @private
   * @param {Object} query - Query to sanitize
   * @returns {Object} Sanitized query
   */
  _sanitizeQuery(query) {
    const sanitized = {
      collection: query.collection,
      constraints: [],
      options: {}
    };

    // Sanitize constraints
    if (query.constraints) {
      sanitized.constraints = query.constraints.map(c => ({
        field: c.field.trim(),
        operator: c.operator,
        value: this._sanitizeValue(c.value)
      }));
    }

    // Sanitize options
    if (query.options) {
      if (query.options.limit !== undefined) {
        sanitized.options.limit = Math.min(
          Math.max(1, Math.floor(query.options.limit)),
          1000
        );
      }

      if (query.options.orderBy) {
        sanitized.options.orderBy = query.options.orderBy.map(o => ({
          field: o.field.trim(),
          direction: o.direction || 'asc'
        }));
      }
    }

    return sanitized;
  }

  /**
   * Sanitize query value
   * 
   * @private
   * @param {*} value - Value to sanitize
   * @returns {*} Sanitized value
   */
  _sanitizeValue(value) {
    if (value === null || value === undefined) {
      return value;
    }

    // Sanitize strings
    if (typeof value === 'string') {
      return value.trim();
    }

    // Sanitize arrays
    if (Array.isArray(value)) {
      return value.map(v => this._sanitizeValue(v));
    }

    // Sanitize objects (remove dangerous keys)
    if (typeof value === 'object') {
      const sanitized = {};
      for (const [key, val] of Object.entries(value)) {
        if (!key.startsWith('$') && !key.startsWith('__')) {
          sanitized[key] = this._sanitizeValue(val);
        }
      }
      return sanitized;
    }

    return value;
  }

  /**
   * Record query rejection for monitoring
   * 
   * @private
   * @param {string} reason - Rejection reason
   */
  _recordRejection(reason) {
    this.stats.rejectedQueries++;
    this.stats.lastRejectionTime = new Date().toISOString();
    
    if (!this.stats.rejectionReasons[reason]) {
      this.stats.rejectionReasons[reason] = 0;
    }
    this.stats.rejectionReasons[reason]++;
  }

  /**
   * Get validation statistics
   * 
   * @returns {Object} Validation statistics
   */
  getStats() {
    return {
      ...this.stats,
      acceptanceRate: this.stats.totalValidations > 0
        ? ((this.stats.totalValidations - this.stats.rejectedQueries) / this.stats.totalValidations * 100).toFixed(2) + '%'
        : '100%'
    };
  }

  /**
   * Reset statistics
   */
  resetStats() {
    this.stats = {
      totalValidations: 0,
      rejectedQueries: 0,
      lastRejectionTime: null,
      rejectionReasons: {}
    };
  }
}

// Export singleton instance and class
const firestoreQueryValidator = new FirestoreQueryValidator();

module.exports = {
  firestoreQueryValidator,
  FirestoreQueryValidator,
  ALLOWED_OPERATORS,
  ALLOWED_COLLECTIONS
};
