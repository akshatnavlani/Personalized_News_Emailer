const { validateEnvironment, validateOrThrow, getEnvironmentSummary, ENV_RULES } = require('../../../src/backend/src/config/envValidator');

// Save original env
const originalEnv = { ...process.env };

describe('Backend Environment Validator', () => {
  beforeEach(() => {
    // Reset environment before each test
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    // Restore original environment
    process.env = originalEnv;
  });

  describe('validateEnvironment', () => {
    test('should pass validation with all default values', () => {
      // Clear optional variables
      delete process.env.FIREBASE_PROJECT_ID;
      delete process.env.FIREBASE_PRIVATE_KEY;
      delete process.env.FIREBASE_CLIENT_EMAIL;
      delete process.env.EMAIL_USER;
      delete process.env.EMAIL_PASSWORD;

      const result = validateEnvironment();
      expect(result.isValid()).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    test('should use default PORT if not provided', () => {
      delete process.env.PORT;
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(true);
      expect(process.env.PORT).toBe('3000');
    });

    test('should validate PORT is a number', () => {
      process.env.PORT = 'invalid';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          field: 'PORT',
          message: expect.stringContaining('number')
        })
      );
    });

    test('should validate PORT is in valid range', () => {
      process.env.PORT = '70000'; // Too high
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
    });

    test('should validate NODE_ENV values', () => {
      process.env.NODE_ENV = 'invalid';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          field: 'NODE_ENV'
        })
      );
    });

    test('should accept valid NODE_ENV values', () => {
      const validEnvs = ['development', 'production', 'test'];
      
      validEnvs.forEach(env => {
        process.env.NODE_ENV = env;
        const result = validateEnvironment();
        expect(result.isValid()).toBe(true);
      });
    });

    test('should validate USE_HTTPS boolean', () => {
      process.env.USE_HTTPS = 'maybe';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
    });

    test('should validate HTTPS_PORT', () => {
      process.env.HTTPS_PORT = 'abc';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
    });

    test('should validate EMAIL_USER format', () => {
      process.env.EMAIL_USER = 'not-an-email';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          field: 'EMAIL_USER'
        })
      );
    });

    test('should validate EMAIL_PASSWORD length', () => {
      process.env.EMAIL_PASSWORD = 'short';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
    });

    test('should validate ALLOWED_ORIGINS format', () => {
      process.env.ALLOWED_ORIGINS = 'localhost,example.com';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
    });

    test('should accept valid ALLOWED_ORIGINS', () => {
      process.env.ALLOWED_ORIGINS = 'http://localhost:5173,https://localhost:5173,https://example.com';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(true);
    });

    test('should validate FRONTEND_URL format', () => {
      process.env.FRONTEND_URL = 'localhost:5173';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
    });

    test('should warn about incomplete Firebase config', () => {
      process.env.FIREBASE_PROJECT_ID = 'test-project';
      // Missing PRIVATE_KEY and CLIENT_EMAIL
      
      const result = validateEnvironment();
      
      expect(result.warnings).toContainEqual(
        expect.objectContaining({
          field: 'FIREBASE',
          message: expect.stringContaining('Incomplete Firebase configuration')
        })
      );
    });

    test('should validate Firebase email format', () => {
      process.env.FIREBASE_CLIENT_EMAIL = 'invalid-email';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
    });

    test('should validate Firebase private key format', () => {
      process.env.FIREBASE_PRIVATE_KEY = 'not-a-pem-key';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
    });

    test('should report info about RSS-only mode', () => {
      delete process.env.FIREBASE_PROJECT_ID;
      delete process.env.FIREBASE_PRIVATE_KEY;
      delete process.env.FIREBASE_CLIENT_EMAIL;
      
      const result = validateEnvironment();
      
      expect(result.info).toContainEqual(
        expect.objectContaining({
          field: 'FIREBASE',
          message: expect.stringContaining('RSS-only')
        })
      );
    });

    test('should warn about incomplete email config', () => {
      process.env.EMAIL_USER = 'test@example.com';
      // Missing EMAIL_PASSWORD
      
      const result = validateEnvironment();
      
      expect(result.warnings).toContainEqual(
        expect.objectContaining({
          field: 'EMAIL',
          message: expect.stringContaining('Incomplete email configuration')
        })
      );
    });
  });

  describe('validateOrThrow', () => {
    test('should not throw with valid environment', () => {
      // Clear optional variables
      delete process.env.FIREBASE_PROJECT_ID;
      delete process.env.EMAIL_USER;
      
      expect(() => validateOrThrow()).not.toThrow();
    });

    test('should throw with invalid environment', () => {
      process.env.PORT = 'invalid';
      
      expect(() => validateOrThrow()).toThrow('Environment validation failed');
    });
  });

  describe('getEnvironmentSummary', () => {
    test('should return summary of all environment variables', () => {
      const summary = getEnvironmentSummary();
      
      expect(summary).toHaveProperty('PORT');
      expect(summary).toHaveProperty('NODE_ENV');
      expect(summary).toHaveProperty('USE_HTTPS');
    });

    test('should mask sensitive values', () => {
      process.env.EMAIL_PASSWORD = 'secret123';
      process.env.FIREBASE_PRIVATE_KEY = '-----BEGIN PRIVATE KEY-----\ntest\n-----END PRIVATE KEY-----';
      
      const summary = getEnvironmentSummary();
      
      expect(summary.EMAIL_PASSWORD).toBe('***');
      expect(summary.FIREBASE_PRIVATE_KEY).toBe('***');
    });

    test('should show defaults for unset variables', () => {
      delete process.env.PORT;
      
      const summary = getEnvironmentSummary();
      
      expect(summary.PORT).toBe(3000);
    });
  });

  describe('ENV_RULES', () => {
    test('should have rules for all critical variables', () => {
      expect(ENV_RULES).toHaveProperty('PORT');
      expect(ENV_RULES).toHaveProperty('NODE_ENV');
      expect(ENV_RULES).toHaveProperty('USE_HTTPS');
      expect(ENV_RULES).toHaveProperty('FIREBASE_PROJECT_ID');
      expect(ENV_RULES).toHaveProperty('EMAIL_USER');
      expect(ENV_RULES).toHaveProperty('ALLOWED_ORIGINS');
    });

    test('should mark sensitive fields correctly', () => {
      expect(ENV_RULES.EMAIL_PASSWORD.sensitive).toBe(true);
      expect(ENV_RULES.FIREBASE_PRIVATE_KEY.sensitive).toBe(true);
      expect(ENV_RULES.PORT.sensitive).toBeUndefined();
    });

    test('should have validators for complex rules', () => {
      expect(ENV_RULES.PORT.validator).toBeDefined();
      expect(ENV_RULES.EMAIL_USER.validator).toBeDefined();
      expect(ENV_RULES.ALLOWED_ORIGINS.validator).toBeDefined();
    });
  });

  describe('Validation Messages', () => {
    test('should provide clear error messages', () => {
      process.env.PORT = 'abc';
      
      const result = validateEnvironment();
      const portError = result.errors.find(e => e.field === 'PORT');
      
      expect(portError.message).toContain('number');
    });

    test('should toString method format errors properly', () => {
      process.env.PORT = 'invalid';
      
      const result = validateEnvironment();
      const output = result.toString();
      
      expect(output).toContain('VALIDATION ERRORS');
      expect(output).toContain('PORT');
    });
  });
});
