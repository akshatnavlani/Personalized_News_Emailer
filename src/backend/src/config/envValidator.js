/**
 * Environment Variable Validator for Backend
 * 
 * Validates required environment variables on server startup
 * Prevents server from starting with invalid/missing configuration
 */

const path = require('path');

/**
 * Environment variable validation rules
 */
const ENV_RULES = {
  // Server Configuration
  PORT: {
    required: false,
    type: 'number',
    default: 3000,
    validator: (val) => {
      const port = parseInt(val, 10);
      return port > 0 && port < 65536;
    },
    errorMessage: 'PORT must be a number between 1 and 65535'
  },
  NODE_ENV: {
    required: false,
    type: 'string',
    default: 'development',
    validator: (val) => ['development', 'production', 'test'].includes(val),
    errorMessage: 'NODE_ENV must be one of: development, production, test'
  },

  // HTTPS Configuration
  USE_HTTPS: {
    required: false,
    type: 'boolean',
    default: 'false',
    validator: (val) => ['true', 'false'].includes(val),
    errorMessage: 'USE_HTTPS must be "true" or "false"'
  },
  HTTPS_PORT: {
    required: false,
    type: 'number',
    default: 3443,
    validator: (val) => {
      const port = parseInt(val, 10);
      return port > 0 && port < 65536;
    },
    errorMessage: 'HTTPS_PORT must be a number between 1 and 65535'
  },

  // Firebase Configuration (Optional - for database features)
  FIREBASE_PROJECT_ID: {
    required: false,
    type: 'string',
    validator: (val) => val.length > 0 && val.length < 100,
    errorMessage: 'FIREBASE_PROJECT_ID must be a valid project ID'
  },
  FIREBASE_PRIVATE_KEY: {
    required: false,
    type: 'string',
    sensitive: true,
    validator: (val) => !val || val.includes('BEGIN PRIVATE KEY'),
    errorMessage: 'FIREBASE_PRIVATE_KEY must be a valid PEM key'
  },
  FIREBASE_CLIENT_EMAIL: {
    required: false,
    type: 'string',
    validator: (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    errorMessage: 'FIREBASE_CLIENT_EMAIL must be a valid email'
  },

  // Email Configuration (Required for email features)
  EMAIL_SERVICE: {
    required: false,
    type: 'string',
    default: 'gmail',
    validator: (val) => !val || ['gmail', 'smtp'].includes(val),
    errorMessage: 'EMAIL_SERVICE must be "gmail" or "smtp"'
  },
  EMAIL_USER: {
    required: false,
    type: 'string',
    validator: (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    errorMessage: 'EMAIL_USER must be a valid email address'
  },
  EMAIL_PASSWORD: {
    required: false,
    type: 'string',
    sensitive: true,
    validator: (val) => !val || val.length >= 8,
    errorMessage: 'EMAIL_PASSWORD must be at least 8 characters'
  },

  // CORS Configuration
  ALLOWED_ORIGINS: {
    required: false,
    type: 'string',
    default: 'http://localhost:5173,https://localhost:5173',
    validator: (val) => {
      if (!val) return true;
      const origins = val.split(',').map(o => o.trim());
      return origins.every(origin => 
        origin.startsWith('http://') || origin.startsWith('https://')
      );
    },
    errorMessage: 'ALLOWED_ORIGINS must be comma-separated URLs starting with http:// or https://'
  },

  // Frontend URL
  FRONTEND_URL: {
    required: false,
    type: 'string',
    default: 'http://localhost:5173',
    validator: (val) => !val || val.startsWith('http://') || val.startsWith('https://'),
    errorMessage: 'FRONTEND_URL must start with http:// or https://'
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

  toString() {
    let output = '';
    
    if (this.errors.length > 0) {
      output += '\n❌ VALIDATION ERRORS:\n';
      this.errors.forEach(({ field, message }) => {
        output += `   - ${field}: ${message}\n`;
      });
    }

    if (this.warnings.length > 0) {
      output += '\n⚠️  WARNINGS:\n';
      this.warnings.forEach(({ field, message }) => {
        output += `   - ${field}: ${message}\n`;
      });
    }

    if (this.info.length > 0) {
      output += '\n📝 INFO:\n';
      this.info.forEach(({ field, message }) => {
        output += `   - ${field}: ${message}\n`;
      });
    }

    return output;
  }
}

/**
 * Validate environment variables
 * @returns {ValidationResult}
 */
function validateEnvironment() {
  const result = new ValidationResult();
  
  // Check .env file exists
  const envPath = path.join(__dirname, '..', '.env');
  const fs = require('fs');
  if (!fs.existsSync(envPath)) {
    result.addWarning('ENV_FILE', 'No .env file found. Using default values and system environment variables.');
  }

  // Validate each rule
  for (const [key, rule] of Object.entries(ENV_RULES)) {
    const value = process.env[key];

    // Check if required
    if (rule.required && !value) {
      result.addError(key, `Required environment variable is missing`);
      continue;
    }

    // Use default if not provided
    if (!value && rule.default !== undefined) {
      process.env[key] = rule.default.toString();
      result.addInfo(key, `Using default value: ${rule.sensitive ? '***' : rule.default}`);
      continue;
    }

    // Skip validation if optional and not provided
    if (!value) {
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
      if (!['true', 'false', '0', '1'].includes(value.toLowerCase())) {
        result.addError(key, `Must be a boolean (true/false), got: ${value}`);
        continue;
      }
    }

    // Custom validator
    if (rule.validator && !rule.validator(value)) {
      result.addError(key, rule.errorMessage || 'Validation failed');
    }
  }

  // Check for Firebase configuration completeness
  const hasFirebaseId = !!process.env.FIREBASE_PROJECT_ID;
  const hasFirebaseKey = !!process.env.FIREBASE_PRIVATE_KEY;
  const hasFirebaseEmail = !!process.env.FIREBASE_CLIENT_EMAIL;
  
  if (hasFirebaseId || hasFirebaseKey || hasFirebaseEmail) {
    if (!(hasFirebaseId && hasFirebaseKey && hasFirebaseEmail)) {
      result.addWarning(
        'FIREBASE', 
        'Incomplete Firebase configuration. All three variables (PROJECT_ID, PRIVATE_KEY, CLIENT_EMAIL) are required for database features.'
      );
    } else {
      result.addInfo('FIREBASE', 'Firebase Admin SDK configured');
    }
  } else {
    result.addInfo('FIREBASE', 'Running in RSS-only mode (no database)');
  }

  // Check for Email configuration
  const hasEmailUser = !!process.env.EMAIL_USER;
  const hasEmailPassword = !!process.env.EMAIL_PASSWORD;
  
  if (hasEmailUser || hasEmailPassword) {
    if (!(hasEmailUser && hasEmailPassword)) {
      result.addWarning(
        'EMAIL',
        'Incomplete email configuration. Both EMAIL_USER and EMAIL_PASSWORD are required for email features.'
      );
    } else {
      result.addInfo('EMAIL', 'Email service configured');
    }
  } else {
    result.addWarning('EMAIL', 'Email service not configured. Email features will not work.');
  }

  return result;
}

/**
 * Validate and throw error if invalid
 * Call this on server startup
 */
function validateOrThrow() {
  const result = validateEnvironment();
  
  console.log('🔍 Validating environment variables...');
  
  if (!result.isValid()) {
    console.error(result.toString());
    throw new Error('Environment validation failed. Please check your .env file.');
  }

  if (result.warnings.length > 0 || result.info.length > 0) {
    console.log(result.toString());
  }

  console.log('✅ Environment validation passed');
}

/**
 * Get environment summary (for debugging)
 * Masks sensitive values
 */
function getEnvironmentSummary() {
  const summary = {};
  
  for (const [key, rule] of Object.entries(ENV_RULES)) {
    const value = process.env[key];
    if (value) {
      summary[key] = rule.sensitive ? '***' : value;
    } else {
      summary[key] = rule.default || 'not set';
    }
  }
  
  return summary;
}

module.exports = {
  validateEnvironment,
  validateOrThrow,
  getEnvironmentSummary,
  ENV_RULES
};
