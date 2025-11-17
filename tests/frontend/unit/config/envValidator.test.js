import { describe, test, expect, beforeEach, vi } from 'vitest';
import { 
  validateEnvironment, 
  validateAndReport,
  validateOrThrow,
  getEnvironmentSummary,
  isEnvironmentValid,
  ENV_RULES 
} from '../../../../src/frontend/src/config/envValidator.js';

// Mock import.meta.env
const mockEnv = {
  DEV: true,
  PROD: false,
  BASE_URL: '/',
  VITE_USE_HTTPS: 'false',
  VITE_FIREBASE_API_KEY: 'AIzaSyBr-QnQ4Edvu1kCeEcdmQYtQYNItd4-StU',
  VITE_FIREBASE_AUTH_DOMAIN: 'test-project.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'test-project',
  VITE_FIREBASE_STORAGE_BUCKET: 'test-project.appspot.com',
  VITE_FIREBASE_MESSAGING_SENDER_ID: '123456789',
  VITE_FIREBASE_APP_ID: '1:123456789:web:abcdef',
  VITE_API_BASE_URL: 'http://localhost:3000/api/news',
  VITE_PREFERENCES_API_BASE_URL: 'http://localhost:3000',
  VITE_SESSION_TIMEOUT_MINUTES: '30'
};

describe('Frontend Environment Validator', () => {
  beforeEach(() => {
    // Mock import.meta.env
    vi.stubGlobal('import', {
      meta: {
        env: { ...mockEnv }
      }
    });
  });

  describe('validateEnvironment', () => {
    test('should pass validation with valid environment', () => {
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    test('should fail when required Firebase variables are missing', () => {
      const originalKey = import.meta.env.VITE_FIREBASE_API_KEY;
      delete import.meta.env.VITE_FIREBASE_API_KEY;
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          field: 'VITE_FIREBASE_API_KEY'
        })
      );
      
      // Restore
      import.meta.env.VITE_FIREBASE_API_KEY = originalKey;
    });

    test('should validate Firebase auth domain format', () => {
      import.meta.env.VITE_FIREBASE_AUTH_DOMAIN = 'invalid-domain';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          field: 'VITE_FIREBASE_AUTH_DOMAIN'
        })
      );
      
      // Restore
      import.meta.env.VITE_FIREBASE_AUTH_DOMAIN = mockEnv.VITE_FIREBASE_AUTH_DOMAIN;
    });

    test('should validate storage bucket format', () => {
      import.meta.env.VITE_FIREBASE_STORAGE_BUCKET = 'invalid-bucket';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
      
      // Restore
      import.meta.env.VITE_FIREBASE_STORAGE_BUCKET = mockEnv.VITE_FIREBASE_STORAGE_BUCKET;
    });

    test('should validate messaging sender ID is numeric', () => {
      import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID = 'not-a-number';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
      
      // Restore
      import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID = mockEnv.VITE_FIREBASE_MESSAGING_SENDER_ID;
    });

    test('should validate Firebase app ID format', () => {
      import.meta.env.VITE_FIREBASE_APP_ID = 'invalid-app-id';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
      
      // Restore
      import.meta.env.VITE_FIREBASE_APP_ID = mockEnv.VITE_FIREBASE_APP_ID;
    });

    test('should validate API URL format', () => {
      import.meta.env.VITE_API_BASE_URL = 'localhost:3000';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
      
      // Restore
      import.meta.env.VITE_API_BASE_URL = mockEnv.VITE_API_BASE_URL;
    });

    test('should validate session timeout range', () => {
      import.meta.env.VITE_SESSION_TIMEOUT_MINUTES = '2000'; // Too high
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
      
      // Restore
      import.meta.env.VITE_SESSION_TIMEOUT_MINUTES = mockEnv.VITE_SESSION_TIMEOUT_MINUTES;
    });

    test('should validate USE_HTTPS boolean', () => {
      import.meta.env.VITE_USE_HTTPS = 'maybe';
      
      const result = validateEnvironment();
      
      expect(result.isValid()).toBe(false);
      
      // Restore
      import.meta.env.VITE_USE_HTTPS = mockEnv.VITE_USE_HTTPS;
    });

    test('should warn about HTTPS/HTTP mismatch', () => {
      import.meta.env.VITE_USE_HTTPS = 'true';
      import.meta.env.VITE_API_BASE_URL = 'http://localhost:3000/api/news';
      
      const result = validateEnvironment();
      
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings).toContainEqual(
        expect.objectContaining({
          field: 'HTTPS_MISMATCH'
        })
      );
      
      // Restore
      import.meta.env.VITE_USE_HTTPS = mockEnv.VITE_USE_HTTPS;
    });

    test('should include mode info', () => {
      const result = validateEnvironment();
      
      expect(result.info).toContainEqual(
        expect.objectContaining({
          field: 'MODE'
        })
      );
    });
  });

  describe('validateAndReport', () => {
    test('should return report with valid environment', () => {
      const consoleLog = vi.spyOn(console, 'log').mockImplementation(() => {});
      
      const report = validateAndReport();
      
      expect(report.valid).toBe(true);
      expect(consoleLog).toHaveBeenCalledWith(expect.stringContaining('Validating'));
      
      consoleLog.mockRestore();
    });

    test('should log errors for invalid environment', () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      delete import.meta.env.VITE_FIREBASE_API_KEY;
      
      const report = validateAndReport();
      
      expect(report.valid).toBe(false);
      expect(consoleError).toHaveBeenCalled();
      
      consoleError.mockRestore();
      import.meta.env.VITE_FIREBASE_API_KEY = mockEnv.VITE_FIREBASE_API_KEY;
    });
  });

  describe('validateOrThrow', () => {
    test('should not throw with valid environment', () => {
      expect(() => validateOrThrow()).not.toThrow();
    });

    test('should throw with invalid environment', () => {
      delete import.meta.env.VITE_FIREBASE_API_KEY;
      
      expect(() => validateOrThrow()).toThrow('Environment validation failed');
      
      import.meta.env.VITE_FIREBASE_API_KEY = mockEnv.VITE_FIREBASE_API_KEY;
    });

    test('should return true when valid', () => {
      const result = validateOrThrow();
      expect(result).toBe(true);
    });
  });

  describe('getEnvironmentSummary', () => {
    test('should return summary object', () => {
      const summary = getEnvironmentSummary();
      
      expect(summary).toHaveProperty('VITE_FIREBASE_API_KEY');
      expect(summary).toHaveProperty('VITE_API_BASE_URL');
      expect(summary).toHaveProperty('MODE');
    });

    test('should mask sensitive values', () => {
      const summary = getEnvironmentSummary();
      
      expect(summary.VITE_FIREBASE_API_KEY).toBe('***');
    });

    test('should show actual values for non-sensitive fields', () => {
      const summary = getEnvironmentSummary();
      
      expect(summary.VITE_API_BASE_URL).toBe(mockEnv.VITE_API_BASE_URL);
    });

    test('should include mode and base URL', () => {
      const summary = getEnvironmentSummary();
      
      expect(summary.MODE).toBeDefined();
      expect(summary.BASE_URL).toBeDefined();
    });
  });

  describe('isEnvironmentValid', () => {
    test('should return true for valid environment', () => {
      expect(isEnvironmentValid()).toBe(true);
    });

    test('should return false for invalid environment', () => {
      delete import.meta.env.VITE_FIREBASE_API_KEY;
      
      expect(isEnvironmentValid()).toBe(false);
      
      import.meta.env.VITE_FIREBASE_API_KEY = mockEnv.VITE_FIREBASE_API_KEY;
    });
  });

  describe('ENV_RULES', () => {
    test('should have rules for all critical variables', () => {
      expect(ENV_RULES).toHaveProperty('VITE_FIREBASE_API_KEY');
      expect(ENV_RULES).toHaveProperty('VITE_FIREBASE_AUTH_DOMAIN');
      expect(ENV_RULES).toHaveProperty('VITE_API_BASE_URL');
    });

    test('should mark Firebase API key as sensitive', () => {
      expect(ENV_RULES.VITE_FIREBASE_API_KEY.sensitive).toBe(true);
    });

    test('should mark required fields correctly', () => {
      expect(ENV_RULES.VITE_FIREBASE_API_KEY.required).toBe(true);
      expect(ENV_RULES.VITE_USE_HTTPS.required).toBe(false);
    });

    test('should have defaults for optional fields', () => {
      expect(ENV_RULES.VITE_USE_HTTPS.default).toBeDefined();
      expect(ENV_RULES.VITE_API_BASE_URL.default).toBeDefined();
    });
  });
});
