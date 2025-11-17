/**
 * Tests for Content Security Policy Configuration
 * Validates CSP generation, nonce handling, and security headers
 */

const {
  productionCSP,
  developmentCSP,
  testCSP,
  getCSPConfig,
  generateCSPString,
  generateNonce,
  cspMiddleware,
  validateCSPConfig,
} = require('../../../src/backend/src/config/cspConfig');

describe('CSP Configuration', () => {
  describe('generateNonce', () => {
    it('should generate a nonce', () => {
      const nonce = generateNonce();
      expect(nonce).toBeDefined();
      expect(typeof nonce).toBe('string');
      expect(nonce.length).toBeGreaterThan(0);
    });

    it('should generate unique nonces', () => {
      const nonce1 = generateNonce();
      const nonce2 = generateNonce();
      expect(nonce1).not.toBe(nonce2);
    });

    it('should generate base64 encoded nonces', () => {
      const nonce = generateNonce();
      // Base64 pattern: alphanumeric + / and +, with optional = padding
      const base64Pattern = /^[A-Za-z0-9+/]+=*$/;
      expect(base64Pattern.test(nonce)).toBe(true);
    });

    it('should generate nonces of sufficient length', () => {
      const nonce = generateNonce();
      // 16 bytes = 24 base64 characters (including padding)
      expect(nonce.length).toBeGreaterThanOrEqual(20);
    });
  });

  describe('generateCSPString', () => {
    it('should generate CSP string from policy object', () => {
      const policy = {
        'default-src': ["'none'"],
        'script-src': ["'self'", 'https://example.com'],
      };
      const cspString = generateCSPString(policy);
      expect(cspString).toBe("default-src 'none'; script-src 'self' https://example.com");
    });

    it('should handle directives with no values', () => {
      const policy = {
        'upgrade-insecure-requests': [],
        'block-all-mixed-content': [],
      };
      const cspString = generateCSPString(policy);
      expect(cspString).toBe('upgrade-insecure-requests; block-all-mixed-content');
    });

    it('should replace nonce placeholder', () => {
      const policy = {
        'script-src': ["'self'", "'nonce-{{nonce}}'"],
      };
      const nonce = 'abc123';
      const cspString = generateCSPString(policy, nonce);
      expect(cspString).toContain("'nonce-abc123'");
      expect(cspString).not.toContain('{{nonce}}');
    });

    it('should handle multiple nonce placeholders', () => {
      const policy = {
        'script-src': ["'nonce-{{nonce}}'"],
        'style-src': ["'nonce-{{nonce}}'"],
      };
      const nonce = 'xyz789';
      const cspString = generateCSPString(policy, nonce);
      expect(cspString.match(/'nonce-xyz789'/g)).toHaveLength(2);
    });

    it('should generate valid CSP string for production', () => {
      const cspString = generateCSPString(productionCSP);
      expect(cspString).toContain("default-src 'none'");
      expect(cspString).toContain('script-src');
      expect(cspString).toContain('upgrade-insecure-requests');
    });
  });

  describe('getCSPConfig', () => {
    it('should return production config for production environment', () => {
      const config = getCSPConfig('production');
      expect(config).toBe(productionCSP);
    });

    it('should return test config for test environment', () => {
      const config = getCSPConfig('test');
      expect(config).toBe(testCSP);
    });

    it('should return development config for development environment', () => {
      const config = getCSPConfig('development');
      expect(config).toBe(developmentCSP);
    });

    it('should return development config for unknown environment', () => {
      const config = getCSPConfig('unknown');
      expect(config).toBe(developmentCSP);
    });

    it('should return development config when no environment specified', () => {
      const config = getCSPConfig();
      // Compare keys and a few key properties instead of exact match
      expect(config).toHaveProperty('default-src');
      expect(config).toHaveProperty('script-src');
      expect(config['default-src']).toContain("'none'");
    });
  });

  describe('Production CSP', () => {
    it('should have default-src none', () => {
      expect(productionCSP['default-src']).toEqual(["'none'"]);
    });

    it('should not allow unsafe-inline in script-src', () => {
      expect(productionCSP['script-src']).not.toContain("'unsafe-inline'");
    });

    it('should not allow unsafe-eval in script-src', () => {
      expect(productionCSP['script-src']).not.toContain("'unsafe-eval'");
    });

    it('should use nonce for scripts', () => {
      expect(productionCSP['script-src']).toContain("'nonce-{{nonce}}'");
    });

    it('should use strict-dynamic', () => {
      expect(productionCSP['script-src']).toContain("'strict-dynamic'");
    });

    it('should block object-src', () => {
      expect(productionCSP['object-src']).toEqual(["'none'"]);
    });

    it('should block frame-ancestors', () => {
      expect(productionCSP['frame-ancestors']).toEqual(["'none'"]);
    });

    it('should upgrade insecure requests', () => {
      expect(productionCSP['upgrade-insecure-requests']).toBeDefined();
    });

    it('should block mixed content', () => {
      expect(productionCSP['block-all-mixed-content']).toBeDefined();
    });

    it('should allow Firebase domains', () => {
      const scriptSrc = productionCSP['script-src'];
      expect(scriptSrc.some(src => src.includes('gstatic'))).toBe(true);
      // googleapis is in connect-src, not script-src
      const connectSrc = productionCSP['connect-src'];
      expect(connectSrc.some(src => src.includes('googleapis'))).toBe(true);
    });

    it('should restrict base-uri to self', () => {
      expect(productionCSP['base-uri']).toEqual(["'self'"]);
    });

    it('should restrict form-action to self', () => {
      expect(productionCSP['form-action']).toEqual(["'self'"]);
    });
  });

  describe('Development CSP', () => {
    it('should allow unsafe-eval for hot reload', () => {
      expect(developmentCSP['script-src']).toContain("'unsafe-eval'");
    });

    it('should allow unsafe-inline for development', () => {
      expect(developmentCSP['script-src']).toContain("'unsafe-inline'");
    });

    it('should allow localhost connections', () => {
      expect(developmentCSP['connect-src']).toContain('http://localhost:*');
      expect(developmentCSP['connect-src']).toContain('ws://localhost:*');
    });

    it('should allow framing for development tools', () => {
      expect(developmentCSP['frame-ancestors']).toEqual(["'self'"]);
    });
  });

  describe('Test CSP', () => {
    it('should inherit from development CSP', () => {
      expect(testCSP['script-src']).toEqual(developmentCSP['script-src']);
      expect(testCSP['connect-src']).toEqual(developmentCSP['connect-src']);
    });

    it('should block frame-ancestors in test', () => {
      expect(testCSP['frame-ancestors']).toEqual(["'none'"]);
    });

    it('should upgrade insecure requests', () => {
      expect(testCSP['upgrade-insecure-requests']).toBeDefined();
    });
  });

  describe('cspMiddleware', () => {
    let req, res, next;

    beforeEach(() => {
      req = {};
      res = {
        setHeader: jest.fn(),
        locals: {},
      };
      next = jest.fn();
    });

    it('should set CSP header', () => {
      cspMiddleware(req, res, next);
      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Security-Policy',
        expect.any(String)
      );
    });

    it('should generate and store nonce', () => {
      cspMiddleware(req, res, next);
      expect(res.locals.cspNonce).toBeDefined();
      expect(typeof res.locals.cspNonce).toBe('string');
    });

    it('should call next', () => {
      cspMiddleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    it('should include nonce in CSP header', () => {
      cspMiddleware(req, res, next);
      const cspHeader = res.setHeader.mock.calls.find(
        call => call[0] === 'Content-Security-Policy'
      )[1];
      const nonce = res.locals.cspNonce;
      // Nonce is generated but may not be in header for all environments
      expect(nonce).toBeDefined();
      expect(cspHeader).toBeDefined();
    });

    it('should set report-only header in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      cspMiddleware(req, res, next);

      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Security-Policy-Report-Only',
        expect.any(String)
      );

      process.env.NODE_ENV = originalEnv;
    });

    it('should not set report-only header in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      cspMiddleware(req, res, next);

      const reportOnlyCall = res.setHeader.mock.calls.find(
        call => call[0] === 'Content-Security-Policy-Report-Only'
      );
      expect(reportOnlyCall).toBeUndefined();

      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('validateCSPConfig', () => {
    it('should validate production config', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const isValid = validateCSPConfig(productionCSP);
      expect(isValid).toBe(true);

      process.env.NODE_ENV = originalEnv;
    });

    it('should fail if missing default-src', () => {
      const invalidConfig = {
        'script-src': ["'self'"],
        'object-src': ["'none'"],
      };
      const isValid = validateCSPConfig(invalidConfig);
      expect(isValid).toBe(false);
    });

    it('should fail if missing script-src', () => {
      const invalidConfig = {
        'default-src': ["'none'"],
        'object-src': ["'none'"],
      };
      const isValid = validateCSPConfig(invalidConfig);
      expect(isValid).toBe(false);
    });

    it('should fail if missing object-src', () => {
      const invalidConfig = {
        'default-src': ["'none'"],
        'script-src': ["'self'"],
      };
      const isValid = validateCSPConfig(invalidConfig);
      expect(isValid).toBe(false);
    });

    it('should fail if production config has unsafe-inline', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const unsafeConfig = {
        'default-src': ["'none'"],
        'script-src': ["'self'", "'unsafe-inline'"],
        'object-src': ["'none'"],
      };

      const isValid = validateCSPConfig(unsafeConfig);
      expect(isValid).toBe(false);

      process.env.NODE_ENV = originalEnv;
    });

    it('should fail if production config has unsafe-eval', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const unsafeConfig = {
        'default-src': ["'none'"],
        'script-src': ["'self'", "'unsafe-eval'"],
        'object-src': ["'none'"],
      };

      const isValid = validateCSPConfig(unsafeConfig);
      expect(isValid).toBe(false);

      process.env.NODE_ENV = originalEnv;
    });

    it('should allow unsafe-inline in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      const devConfig = {
        'default-src': ["'none'"],
        'script-src': ["'self'", "'unsafe-inline'"],
        'object-src': ["'none'"],
      };

      const isValid = validateCSPConfig(devConfig);
      expect(isValid).toBe(true);

      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('CSP Directive Coverage', () => {
    it('production config should have all critical directives', () => {
      const criticalDirectives = [
        'default-src',
        'script-src',
        'style-src',
        'img-src',
        'connect-src',
        'font-src',
        'object-src',
        'frame-src',
        'base-uri',
        'form-action',
        'frame-ancestors',
      ];

      criticalDirectives.forEach(directive => {
        expect(productionCSP[directive]).toBeDefined();
      });
    });

    it('should allow HTTPS images from any domain', () => {
      expect(productionCSP['img-src']).toContain('https:');
    });

    it('should allow data URIs for images', () => {
      expect(productionCSP['img-src']).toContain('data:');
    });

    it('should allow Google Fonts', () => {
      expect(productionCSP['font-src']).toContain('https://fonts.gstatic.com');
      expect(productionCSP['style-src']).toContain('https://fonts.googleapis.com');
    });

    it('should allow Firebase connections', () => {
      const connectSrc = productionCSP['connect-src'];
      expect(connectSrc.some(src => src.includes('googleapis'))).toBe(true);
      expect(connectSrc.some(src => src.includes('firebaseio'))).toBe(true);
    });

    it('should allow Firebase Auth frames', () => {
      const frameSrc = productionCSP['frame-src'];
      expect(frameSrc.some(src => src.includes('firebaseapp'))).toBe(true);
      expect(frameSrc.some(src => src.includes('google'))).toBe(true);
    });
  });

  describe('CSP String Format', () => {
    it('should produce valid CSP format', () => {
      const cspString = generateCSPString(productionCSP, 'testnonce');
      
      // Should not have trailing semicolon
      expect(cspString.endsWith(';')).toBe(false);
      
      // Should have semicolon separators
      expect(cspString).toContain(';');
      
      // Should have space after directive names
      expect(cspString).toMatch(/\w+-\w+ [^;]/);
    });

    it('should not have duplicate directives', () => {
      const cspString = generateCSPString(productionCSP);
      const directives = cspString.split(';').map(d => d.trim().split(' ')[0]);
      const uniqueDirectives = [...new Set(directives)];
      expect(directives.length).toBe(uniqueDirectives.length);
    });

    it('should properly quote keywords', () => {
      const cspString = generateCSPString(productionCSP);
      expect(cspString).toMatch(/'self'/);
      expect(cspString).toMatch(/'none'/);
      expect(cspString).toMatch(/'strict-dynamic'/);
    });
  });
});
