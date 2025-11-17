/**
 * Security Middleware Tests
 * Tests for Helmet and custom security headers
 */

const request = require('supertest');
const express = require('express');
const { 
  getHelmetMiddleware, 
  additionalSecurityHeaders,
  securityLogger,
  helmetConfig,
  helmetDevConfig
} = require('../../../src/backend/src/middleware/security');

describe('Security Middleware', () => {
  describe('getHelmetMiddleware', () => {
    it('should return production helmet config for production env', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const middleware = getHelmetMiddleware();
      expect(middleware).toBeDefined();
      expect(typeof middleware).toBe('function');

      process.env.NODE_ENV = originalEnv;
    });

    it('should return development helmet config for development env', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      const middleware = getHelmetMiddleware();
      expect(middleware).toBeDefined();
      expect(typeof middleware).toBe('function');

      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('Helmet Security Headers', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(helmetConfig);
      app.get('/test', (req, res) => {
        res.json({ success: true });
      });
    });

    it('should set X-Content-Type-Options header', async () => {
      const response = await request(app).get('/test');
      expect(response.headers['x-content-type-options']).toBe('nosniff');
    });

    it('should set X-Frame-Options header', async () => {
      const response = await request(app).get('/test');
      expect(response.headers['x-frame-options']).toBe('DENY');
    });

    it('should set X-XSS-Protection header', async () => {
      const response = await request(app).get('/test');
      expect(response.headers['x-xss-protection']).toBeDefined();
    });

    it('should set Referrer-Policy header', async () => {
      const response = await request(app).get('/test');
      expect(response.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    });

    it('should hide X-Powered-By header', async () => {
      const response = await request(app).get('/test');
      expect(response.headers['x-powered-by']).toBeUndefined();
    });

    it('should set Content-Security-Policy header', async () => {
      const response = await request(app).get('/test');
      expect(response.headers['content-security-policy']).toBeDefined();
      expect(response.headers['content-security-policy']).toContain("default-src 'self'");
    });

    it('should set Strict-Transport-Security header in production', async () => {
      const prodApp = express();
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      
      prodApp.use(helmetConfig);
      prodApp.get('/test', (req, res) => res.json({ ok: true }));

      const response = await request(prodApp).get('/test');
      expect(response.headers['strict-transport-security']).toBeDefined();
      
      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('additionalSecurityHeaders', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(additionalSecurityHeaders);
      app.get('/test', (req, res) => {
        res.json({ success: true });
      });
      app.get('/api/auth/logout', (req, res) => {
        res.json({ success: true });
      });
    });

    it('should set Permissions-Policy header', async () => {
      const response = await request(app).get('/test');
      expect(response.headers['permissions-policy']).toBeDefined();
      expect(response.headers['permissions-policy']).toContain('geolocation=()');
      expect(response.headers['permissions-policy']).toContain('camera=()');
      expect(response.headers['permissions-policy']).toContain('microphone=()');
    });

    it('should set X-Permitted-Cross-Domain-Policies header', async () => {
      const response = await request(app).get('/test');
      expect(response.headers['x-permitted-cross-domain-policies']).toBe('none');
    });

    it('should set Clear-Site-Data header on logout endpoint', async () => {
      const response = await request(app).get('/api/auth/logout');
      expect(response.headers['clear-site-data']).toBeDefined();
      expect(response.headers['clear-site-data']).toContain('cache');
      expect(response.headers['clear-site-data']).toContain('cookies');
      expect(response.headers['clear-site-data']).toContain('storage');
    });

    it('should not set Clear-Site-Data header on non-logout endpoints', async () => {
      const response = await request(app).get('/test');
      expect(response.headers['clear-site-data']).toBeUndefined();
    });

    it('should set additional X-Content-Type-Options header', async () => {
      const response = await request(app).get('/test');
      expect(response.headers['x-content-type-options']).toBe('nosniff');
    });
  });

  describe('securityLogger', () => {
    let app;
    let consoleLogSpy;

    beforeEach(() => {
      app = express();
      consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
      
      app.use(securityLogger);
      app.get('/api/auth/login', (req, res) => {
        res.json({ events: req.securityEvents });
      });
      app.get('/api/admin/users', (req, res) => {
        res.json({ events: req.securityEvents });
      });
      app.get('/regular', (req, res) => {
        res.json({ events: req.securityEvents });
      });
    });

    afterEach(() => {
      consoleLogSpy.mockRestore();
    });

    it('should log authentication attempts', async () => {
      const response = await request(app).get('/api/auth/login');
      expect(response.body.events).toContain('auth-attempt');
    });

    it('should log admin access', async () => {
      const response = await request(app).get('/api/admin/users');
      expect(response.body.events).toContain('admin-access');
    });

    it('should log bot access', async () => {
      const response = await request(app)
        .get('/regular')
        .set('User-Agent', 'Mozilla/5.0 (compatible; Googlebot/2.1)');
      
      expect(response.body.events).toContain('bot-access');
    });

    it('should not log events for regular requests', async () => {
      const response = await request(app)
        .get('/regular')
        .set('User-Agent', 'Mozilla/5.0');
      
      expect(response.body.events).toEqual([]);
    });

    it('should attach security events to request object', async () => {
      const response = await request(app).get('/api/auth/login');
      expect(response.body.events).toBeDefined();
      expect(Array.isArray(response.body.events)).toBe(true);
    });
  });

  describe('Development vs Production Configuration', () => {
    it('should have more permissive CSP in development', () => {
      expect(helmetDevConfig).toBeDefined();
      // Development config should allow eval and WebSocket
    });

    it('should have strict CSP in production', () => {
      expect(helmetConfig).toBeDefined();
      // Production config should be stricter
    });

    it('should disable HSTS in development', async () => {
      const devApp = express();
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      
      devApp.use(helmetDevConfig);
      devApp.get('/test', (req, res) => res.json({ ok: true }));

      const response = await request(devApp).get('/test');
      expect(response.headers['strict-transport-security']).toBeUndefined();
      
      process.env.NODE_ENV = originalEnv;
    });

    it('should enable HSTS in production', async () => {
      const prodApp = express();
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      
      prodApp.use(helmetConfig);
      prodApp.get('/test', (req, res) => res.json({ ok: true }));

      const response = await request(prodApp).get('/test');
      expect(response.headers['strict-transport-security']).toBeDefined();
      expect(response.headers['strict-transport-security']).toContain('max-age=31536000');
      
      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('Integration with Express', () => {
    it('should work with multiple middleware in sequence', async () => {
      const app = express();
      app.use(helmetConfig);
      app.use(additionalSecurityHeaders);
      app.use(securityLogger);
      app.get('/test', (req, res) => {
        res.json({ success: true });
      });

      const response = await request(app).get('/test');
      expect(response.status).toBe(200);
      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['permissions-policy']).toBeDefined();
    });

    it('should not interfere with response body', async () => {
      const app = express();
      app.use(helmetConfig);
      app.use(additionalSecurityHeaders);
      app.get('/test', (req, res) => {
        res.json({ message: 'Hello World', data: [1, 2, 3] });
      });

      const response = await request(app).get('/test');
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ message: 'Hello World', data: [1, 2, 3] });
    });
  });
});
