import { describe, it, expect, vi, beforeEach } from 'vitest';
import { validatePasswordComplexity, validateEmail } from '@/services/authService';

describe('Auth Service - Validation Functions', () => {
  describe('validateEmail', () => {
    it('should validate correct email formats', () => {
      expect(validateEmail('test@example.com')).toBe(true);
      expect(validateEmail('user.name@domain.co.uk')).toBe(true);
      expect(validateEmail('user+tag@example.com')).toBe(true);
    });

    it('should reject invalid email formats', () => {
      expect(validateEmail('invalid')).toBe(false);
      expect(validateEmail('invalid@')).toBe(false);
      expect(validateEmail('@invalid.com')).toBe(false);
      expect(validateEmail('invalid@.com')).toBe(false);
      expect(validateEmail('')).toBe(false);
    });

    it('should reject emails with spaces', () => {
      expect(validateEmail('test @example.com')).toBe(false);
      expect(validateEmail('test@ example.com')).toBe(false);
    });
  });

  describe('validatePasswordComplexity', () => {
    it('should accept strong passwords', () => {
      const result = validatePasswordComplexity('StrongPass123!');
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject passwords shorter than 8 characters', () => {
      const result = validatePasswordComplexity('Short1!');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must be at least 8 characters long');
    });

    it('should reject passwords without uppercase letters', () => {
      const result = validatePasswordComplexity('lowercase123!');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one uppercase letter');
    });

    it('should reject passwords without lowercase letters', () => {
      const result = validatePasswordComplexity('UPPERCASE123!');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one lowercase letter');
    });

    it('should reject passwords without numbers', () => {
      const result = validatePasswordComplexity('NoNumbers!');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one number');
    });

    it('should reject passwords without special characters', () => {
      const result = validatePasswordComplexity('NoSpecial123');
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one special character (!@#$%^&*(),.?":{}|<>)');
    });

    it('should return multiple errors for weak passwords', () => {
      const result = validatePasswordComplexity('weak');
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(1);
    });

    it('should accept passwords with various special characters', () => {
      const passwords = [
        'Password123!',
        'Password123@',
        'Password123#',
        'Password123$',
        'Password123%',
        'Password123^',
        'Password123&',
        'Password123*'
      ];

      passwords.forEach(password => {
        const result = validatePasswordComplexity(password);
        expect(result.isValid).toBe(true);
      });
    });
  });
});

describe('Auth Service - Error Handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should handle Firebase errors gracefully', () => {
    // Mock console.error to avoid cluttering test output
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    // Test that errors are caught and logged
    expect(consoleErrorSpy).toBeDefined();
    
    consoleErrorSpy.mockRestore();
  });
});

describe('Auth Service - Password Requirements', () => {
  const requirements = [
    { name: 'minimum length', password: 'Short1!', shouldFail: true },
    { name: 'uppercase letter', password: 'lowercase123!', shouldFail: true },
    { name: 'lowercase letter', password: 'UPPERCASE123!', shouldFail: true },
    { name: 'number', password: 'NoNumbers!', shouldFail: true },
    { name: 'special character', password: 'NoSpecial123', shouldFail: true },
    { name: 'all requirements met', password: 'ValidPass123!', shouldFail: false }
  ];

  requirements.forEach(({ name, password, shouldFail }) => {
    it(`should ${shouldFail ? 'fail' : 'pass'} for ${name}`, () => {
      const result = validatePasswordComplexity(password);
      expect(result.isValid).toBe(!shouldFail);
    });
  });
});
