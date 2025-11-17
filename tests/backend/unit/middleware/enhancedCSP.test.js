/**
 * Unit Tests for Enhanced CSP Middleware
 * 
 * Tests Content Security Policy configuration including:
 * - Nonce generation
 * - Environment-specific CSP policies
 * - CSP violation detection
 * - Contextual CSP configurations
 * 
 * SM-19 Checkpoint 2: Enhanced XSS Protection
 */

const {
  generateNonce,
  addNonce,
  getCSPConfig,
  validateCSPConfig,
  getContextualCSP
} = require('../../../../src/backend/src/middleware/enhancedCSP');

describe('Enhanced CSP Middleware', () => {
  describe('generateNonce', () => {
    it('should generate a nonce', () => {
      const nonce = generateNonce();
      
      expect(nonce).toBeTruthy();
      expect(typeof nonce).toBe('string');
      expect(nonce.length).toBeGreaterThan(0);
    });

    it('should generate unique nonces', () => {
      const nonce1 = generateNonce();
      const nonce2 = generateNonce();
      
      expect(nonce1).not.toBe(nonce2);
    });

    it('should generate base64-encoded nonces', () => {
      const nonce = generateNonce();
      
      // Base64 regex pattern
      const base64Pattern = /^[A-Za-z0-9+/=]+$/;
      expect(base64Pattern.test(nonce)).toBe(true);
    });
  });

  describe('addNonce', () => {
    it('should add nonce to res.locals', () => {
      const req = {};
      const res = { locals: {} };
      const next = jest.fn();

      const middleware = addNonce();
      middleware(req, res, next);

      expect(res.locals.cspNonce).toBeTruthy();
      expect(typeof res.locals.cspNonce).toBe('string');
      expect(next).toHaveBeenCalled();
    });

    it('should call next after adding nonce', () => {
      const req = {};
      const res = { locals: {} };
      const next = jest.fn();

      const middleware = addNonce();
      middleware(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('getCSPConfig', () => {
    it('should return CSP configuration for production', () => {
      const config = getCSPConfig({ env: 'production', nonce: 'test123' });

      expect(config).toHaveProperty('directives');
      expect(config.directives).toHaveProperty('defaultSrc');
      expect(config.directives).toHaveProperty('scriptSrc');
      expect(config.directives).toHaveProperty('objectSrc');
    });

    it('should include nonce in scriptSrc', () => {
      const nonce = 'abc123def456';
      const config = getCSPConfig({ env: 'production', nonce });

      expect(config.directives.scriptSrc).toContain(`'nonce-${nonce}'`);
    });

    it('should include nonce in styleSrc', () => {
      const nonce = 'xyz789';
      const config = getCSPConfig({ env: 'production', nonce });

      expect(config.directives.styleSrc).toContain(`'nonce-${nonce}'`);
    });

    it('should block objects in production', () => {
      const config = getCSPConfig({ env: 'production' });

      expect(config.directives.objectSrc).toContain("'none'");
    });

    it('should block frames in production', () => {
      const config = getCSPConfig({ env: 'production' });

      expect(config.directives.frameSrc).toContain("'none'");
      expect(config.directives.frameAncestors).toContain("'none'");
    });

    it('should upgrade insecure requests in production', () => {
      const config = getCSPConfig({ env: 'production' });

      expect(config.directives).toHaveProperty('upgradeInsecureRequests');
    });

    it('should allow unsafe-eval in development', () => {
      const config = getCSPConfig({ env: 'development' });

      expect(config.directives.scriptSrc).toContain("'unsafe-eval'");
    });

    it('should allow WebSocket in development for HMR', () => {
      const config = getCSPConfig({ env: 'development' });

      expect(config.directives.connectSrc).toContain('ws:');
      expect(config.directives.connectSrc).toContain('wss:');
    });

    it('should not upgrade insecure requests in development', () => {
      const config = getCSPConfig({ env: 'development' });

      expect(config.directives.upgradeInsecureRequests).toBeUndefined();
    });

    it('should support report-only mode', () => {
      const config = getCSPConfig({ reportOnly: true });

      expect(config.reportOnly).toBe(true);
    });

    it('should fallback to unsafe-inline when no nonce', () => {
      const config = getCSPConfig({ env: 'production', nonce: '' });

      expect(config.directives.scriptSrc).toContain("'unsafe-inline'");
    });

    it('should allow Firebase Auth endpoints', () => {
      const config = getCSPConfig();

      expect(config.directives.connectSrc).toContain('https://identitytoolkit.googleapis.com');
      expect(config.directives.connectSrc).toContain('https://securetoken.googleapis.com');
    });

    it('should allow external images', () => {
      const config = getCSPConfig();

      expect(config.directives.imgSrc).toContain('https:');
      expect(config.directives.imgSrc).toContain('data:');
    });
  });

  describe('validateCSPConfig', () => {
    it('should validate valid CSP configuration', () => {
      const config = {
        directives: {
          'defaultSrc': ["'self'"],
          'scriptSrc': ["'self'", "'nonce-abc123'"],
          'objectSrc': ["'none'"]
        }
      };

      const result = validateCSPConfig(config);

      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should detect missing directives', () => {
      const config = {};

      const result = validateCSPConfig(config);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('CSP configuration missing directives');
    });

    it('should warn about unsafe-inline', () => {
      const config = {
        directives: {
          'defaultSrc': ["'self'"],
          'scriptSrc': ["'self'", "'unsafe-inline'"],
          'objectSrc': ["'none'"]
        }
      };

      const result = validateCSPConfig(config);

      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings.some(w => w.includes('unsafe-inline'))).toBe(true);
    });

    it('should warn about unsafe-eval', () => {
      const config = {
        directives: {
          'defaultSrc': ["'self'"],
          'scriptSrc': ["'self'", "'unsafe-eval'"],
          'objectSrc': ["'none'"]
        }
      };

      const result = validateCSPConfig(config);

      expect(result.warnings.some(w => w.includes('unsafe-eval'))).toBe(true);
    });

    it('should error on wildcard in defaultSrc', () => {
      const config = {
        directives: {
          'defaultSrc': ['*'],
          'scriptSrc': ["'self'"],
          'objectSrc': ["'none'"]
        }
      };

      const result = validateCSPConfig(config);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('wildcard'))).toBe(true);
    });

    it('should error on wildcard in scriptSrc', () => {
      const config = {
        directives: {
          'defaultSrc': ["'self'"],
          'scriptSrc': ['*'],
          'objectSrc': ["'none'"]
        }
      };

      const result = validateCSPConfig(config);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('scriptSrc'))).toBe(true);
    });

    it('should warn about missing critical directives', () => {
      const config = {
        directives: {
          'imgSrc': ["'self'"]
        }
      };

      const result = validateCSPConfig(config);

      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings.some(w => w.includes('defaultSrc'))).toBe(true);
    });
  });

  describe('getContextualCSP', () => {
    it('should return API-only CSP', () => {
      const config = getContextualCSP('api');

      expect(config.directives.scriptSrc).toContain("'none'");
      expect(config.directives.styleSrc).toContain("'none'");
      expect(config.directives.defaultSrc).toContain("'none'");
    });

    it('should return frontend CSP with nonce placeholder', () => {
      const config = getContextualCSP('frontend');

      expect(config.directives.scriptSrc).toContain("'nonce-{NONCE}'");
      expect(config.directives.styleSrc).toContain("'nonce-{NONCE}'");
    });

    it('should return email CSP with no scripts', () => {
      const config = getContextualCSP('email');

      expect(config.directives.scriptSrc).toContain("'none'");
      expect(config.directives.styleSrc).toContain("'unsafe-inline'"); // Email clients need inline styles
    });

    it('should allow all images in email context', () => {
      const config = getContextualCSP('email');

      expect(config.directives.imgSrc).toContain('*');
    });

    it('should fallback to frontend for unknown context', () => {
      const config = getContextualCSP('unknown');

      expect(config.directives.defaultSrc).toContain("'self'");
    });

    it('should block frames in all contexts', () => {
      const apiConfig = getContextualCSP('api');
      const frontendConfig = getContextualCSP('frontend');
      const emailConfig = getContextualCSP('email');

      expect(apiConfig.directives.frameAncestors).toContain("'none'");
      expect(frontendConfig.directives.frameAncestors).toContain("'none'");
      expect(emailConfig.directives.frameAncestors).toContain("'none'");
    });
  });

  describe('CSP Security Best Practices', () => {
    it('should not allow data URIs in scriptSrc', () => {
      const config = getCSPConfig({ env: 'production' });

      expect(config.directives.scriptSrc).not.toContain('data:');
    });

    it('should not allow blob URIs in scriptSrc', () => {
      const config = getCSPConfig({ env: 'production' });

      expect(config.directives.scriptSrc).not.toContain('blob:');
    });

    it('should restrict form submissions to self', () => {
      const config = getCSPConfig();

      expect(config.directives.formAction).toContain("'self'");
    });

    it('should restrict base URI to self', () => {
      const config = getCSPConfig();

      expect(config.directives.baseUri).toContain("'self'");
    });

    it('should only allow self for fonts', () => {
      const config = getCSPConfig();

      expect(config.directives.fontSrc).toContain("'self'");
      expect(config.directives.fontSrc.length).toBe(1);
    });
  });
});
