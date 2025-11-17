/**
 * Environment Variable Validator for Frontend
 * 
 * Validates required Vite environment variables on app initialization
 * All frontend env vars must be prefixed with VITE_
 */

/**
 * Environment variable validation rules
 */
const ENV_RULES = {
  // HTTPS Configuration
  VITE_USE_HTTPS: {
    required: false,
    type: 'boolean',
    default: 'false',
    validator: (val) => ['true', 'false'].includes(val?.toLowerCase()),
    errorMessage: 'VITE_USE_HTTPS must be "true" or "false"'
  },

  // Firebase Configuration (Required for authentication)
  VITE_FIREBASE_API_KEY: {
    required: true,
    type: 'string',
    sensitive: true,
    validator: (val) => val && val.length > 20,
    errorMessage: 'VITE_FIREBASE_API_KEY is required and must be valid'
  },
  VITE_FIREBASE_AUTH_DOMAIN: {
    required: true,
    type: 'string',
    validator: (val) => val && val.includes('.firebaseapp.com'),
    errorMessage: 'VITE_FIREBASE_AUTH_DOMAIN must be a valid Firebase domain'
  },
  VITE_FIREBASE_PROJECT_ID: {
    required: true,
    type: 'string',
    validator: (val) => val && val.length > 0,
    errorMessage: 'VITE_FIREBASE_PROJECT_ID is required'
  },
  VITE_FIREBASE_STORAGE_BUCKET: {
    required: true,
    type: 'string',
    validator: (val) => val && (val.includes('.appspot.com') || val.includes('.firebasestorage.app')),
    errorMessage: 'VITE_FIREBASE_STORAGE_BUCKET must be a valid storage bucket'
  },
  VITE_FIREBASE_MESSAGING_SENDER_ID: {
    required: true,
    type: 'string',
    validator: (val) => val && /^\d+$/.test(val),
    errorMessage: 'VITE_FIREBASE_MESSAGING_SENDER_ID must be numeric'
  },
  VITE_FIREBASE_APP_ID: {
    required: true,
    type: 'string',
    validator: (val) => val && val.includes(':'),
    errorMessage: 'VITE_FIREBASE_APP_ID must be a valid Firebase app ID'
  },

  // API Configuration
  VITE_API_BASE_URL: {
    required: false,
    type: 'string',
    default: 'http://localhost:3000/api/news',
    validator: (val) => !val || val.startsWith('http://') || val.startsWith('https://'),
    errorMessage: 'VITE_API_BASE_URL must start with http:// or https://'
  },
  VITE_PREFERENCES_API_BASE_URL: {
    required: false,
    type: 'string',
    default: 'http://localhost:3000',
    validator: (val) => !val || val.startsWith('http://') || val.startsWith('https://'),
    errorMessage: 'VITE_PREFERENCES_API_BASE_URL must start with http:// or https://'
  },

  // Session Configuration
  VITE_SESSION_TIMEOUT_MINUTES: {
    required: false,
    type: 'number',
    default: '30',
    validator: (val) => {
      const num = parseInt(val, 10);
      return !isNaN(num) && num > 0 && num <= 1440; // Max 24 hours
    },
    errorMessage: 'VITE_SESSION_TIMEOUT_MINUTES must be between 1 and 1440'
  }
};

/**
 * Validation result class
 */
class ValidationResult {
  constructor() {
    this.errors = [];
    this.warnings = [];
    this.info = [];
  }

  addError(field, message) {
    this.errors.push({ field, message });
  }

  addWarning(field, message) {
    this.warnings.push({ field, message });
  }

  addInfo(field, message) {
    this.info.push({ field, message });
  }

  isValid() {
    return this.errors.length === 0;
  }

  getReport() {
    return {
      valid: this.isValid(),
      errors: this.errors,
      warnings: this.warnings,
      info: this.info
    };
  }
}

/**
 * Validate environment variables
 * @returns {ValidationResult}
 */
export function validateEnvironment() {
  const result = new ValidationResult();
  
  // Check if we're in development mode
  const isDevelopment = import.meta.env.DEV;
  const isProduction = import.meta.env.PROD;
  
  result.addInfo('MODE', isDevelopment ? 'Development' : isProduction ? 'Production' : 'Unknown');

  // Validate each rule
  for (const [key, rule] of Object.entries(ENV_RULES)) {
    const value = import.meta.env[key];

    // Check if required
    if (rule.required && !value) {
      result.addError(key, 'Required environment variable is missing');
      continue;
    }

    // Use default if not provided and available
    if (!value) {
      if (rule.default !== undefined) {
        result.addInfo(key, `Using default value: ${rule.sensitive ? '***' : rule.default}`);
      }
      continue;
    }

    // Type validation
    if (rule.type === 'number') {
      const numValue = parseInt(value, 10);
      if (isNaN(numValue)) {
        result.addError(key, `Must be a number, got: ${value}`);
        continue;
      }
    }

    if (rule.type === 'boolean') {
      if (!['true', 'false'].includes(value.toLowerCase())) {
        result.addError(key, `Must be "true" or "false", got: ${value}`);
        continue;
      }
    }

    // Custom validator
    if (rule.validator && !rule.validator(value)) {
      result.addError(key, rule.errorMessage || 'Validation failed');
    }
  }

  // Additional validation: Check API URL consistency
  const useHttps = import.meta.env.VITE_USE_HTTPS === 'true';
  const apiUrl = import.meta.env.VITE_API_BASE_URL || ENV_RULES.VITE_API_BASE_URL.default;
  
  if (useHttps && apiUrl.startsWith('http://')) {
    result.addWarning(
      'HTTPS_MISMATCH',
      'HTTPS is enabled but API URL uses HTTP. This may cause mixed content warnings.'
    );
  }

  return result;
}

/**
 * Validate and log results
 * Call this in main.jsx before mounting React app
 */
export function validateAndReport() {
  const result = validateEnvironment();
  const report = result.getReport();

  console.log('🔍 Validating frontend environment variables...');

  if (report.errors.length > 0) {
    console.error('❌ ENVIRONMENT VALIDATION ERRORS:');
    report.errors.forEach(({ field, message }) => {
      console.error(`   - ${field}: ${message}`);
    });
  }

  if (report.warnings.length > 0) {
    console.warn('⚠️  ENVIRONMENT WARNINGS:');
    report.warnings.forEach(({ field, message }) => {
      console.warn(`   - ${field}: ${message}`);
    });
  }

  if (report.info.length > 0 && import.meta.env.DEV) {
    console.log('📝 ENVIRONMENT INFO:');
    report.info.forEach(({ field, message }) => {
      console.log(`   - ${field}: ${message}`);
    });
  }

  if (report.valid) {
    console.log('✅ Frontend environment validation passed');
  } else {
    console.error('❌ Frontend environment validation failed');
    console.error('Please check your .env file and ensure all required variables are set.');
  }

  return report;
}

/**
 * Validate and throw error if invalid
 * Use this for critical validation during app initialization
 */
export function validateOrThrow() {
  const result = validateEnvironment();
  
  if (!result.isValid()) {
    const report = result.getReport();
    const errorMessages = report.errors.map(e => `${e.field}: ${e.message}`).join('\n');
    throw new Error(`Environment validation failed:\n${errorMessages}`);
  }
  
  return true;
}

/**
 * Get safe environment summary (for debugging)
 * Masks sensitive values
 */
export function getEnvironmentSummary() {
  const summary = {};
  
  for (const [key, rule] of Object.entries(ENV_RULES)) {
    const value = import.meta.env[key];
    if (value) {
      summary[key] = rule.sensitive ? '***' : value;
    } else {
      summary[key] = rule.default || 'not set';
    }
  }
  
  summary.MODE = import.meta.env.DEV ? 'development' : 'production';
  summary.BASE_URL = import.meta.env.BASE_URL;
  
  return summary;
}

/**
 * Check if environment is properly configured
 * Returns boolean - useful for conditional rendering
 */
export function isEnvironmentValid() {
  const result = validateEnvironment();
  return result.isValid();
}

export { ENV_RULES };
