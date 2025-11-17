/**
 * Rate Limiter Middleware Tests
 * Tests for rate limiting functionality
 */

const request = require('supertest');
const express = require('express');
const { 
  apiLimiter, 
  authLimiter, 
  emailLimiter, 
  rssLimiter,
  createCustomLimiter 
} = require('../../../src/backend/src/middleware/rateLimiter');

describe('Rate Limiter Middleware', () => {
  describe('apiLimiter', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(apiLimiter);
      app.get('/api/test', (req, res) => {
        res.json({ success: true });
      });
    });

    it('should allow requests within limit', async () => {
      const response = await request(app).get('/api/test');
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ success: true });
    });

    it('should include rate limit headers', async () => {
      const response = await request(app).get('/api/test');
      expect(response.headers).toHaveProperty('ratelimit-limit');
      expect(response.headers).toHaveProperty('ratelimit-remaining');
      expect(response.headers).toHaveProperty('ratelimit-reset');
    });

    it('should block requests after exceeding limit', async () => {
      // Make 100 requests (the limit)
      for (let i = 0; i < 100; i++) {
        await request(app).get('/api/test');
      }

      // The 101st request should be rate limited
      const response = await request(app).get('/api/test');
      expect(response.status).toBe(429);
      expect(response.body).toHaveProperty('error', 'Too many requests');
    }, 30000); // Increase timeout for many requests

    it('should return proper error message when rate limited', async () => {
      // Exceed the rate limit
      for (let i = 0; i < 101; i++) {
        await request(app).get('/api/test');
      }

      const response = await request(app).get('/api/test');
      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('retryAfter');
    }, 30000);
  });

  describe('authLimiter', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(authLimiter);
      app.post('/auth/login', (req, res) => {
        res.json({ success: true });
      });
    });

    it('should allow authentication requests within limit', async () => {
      const response = await request(app).post('/auth/login');
      expect(response.status).toBe(200);
    });

    it('should have stricter limits than apiLimiter', async () => {
      // Auth limiter should have a lower limit (5 vs 100)
      for (let i = 0; i < 5; i++) {
        await request(app).post('/auth/login');
      }

      const response = await request(app).post('/auth/login');
      expect(response.status).toBe(429);
      expect(response.body.error).toContain('authentication');
    });

    it('should return authentication-specific error message', async () => {
      for (let i = 0; i < 6; i++) {
        await request(app).post('/auth/login');
      }

      const response = await request(app).post('/auth/login');
      expect(response.body.message).toContain('locked');
      expect(response.body.message).toContain('15 minutes');
    });
  });

  describe('emailLimiter', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(emailLimiter);
      app.post('/api/email/send', (req, res) => {
        res.json({ success: true });
      });
    });

    it('should allow email requests within limit', async () => {
      const response = await request(app).post('/api/email/send');
      expect(response.status).toBe(200);
    });

    it('should block excessive email requests', async () => {
      // Email limiter allows 10 requests per hour
      for (let i = 0; i < 10; i++) {
        await request(app).post('/api/email/send');
      }

      const response = await request(app).post('/api/email/send');
      expect(response.status).toBe(429);
      expect(response.body.error).toContain('Email');
    });

    it('should return email-specific error message', async () => {
      for (let i = 0; i < 11; i++) {
        await request(app).post('/api/email/send');
      }

      const response = await request(app).post('/api/email/send');
      expect(response.body.message).toContain('emails');
    });
  });

  describe('rssLimiter', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(rssLimiter);
      app.get('/api/rss/fetch', (req, res) => {
        res.json({ success: true });
      });
    });

    it('should allow RSS requests within limit', async () => {
      const response = await request(app).get('/api/rss/fetch');
      expect(response.status).toBe(200);
    });

    it('should block excessive RSS requests', async () => {
      // RSS limiter allows 30 requests per 5 minutes
      for (let i = 0; i < 30; i++) {
        await request(app).get('/api/rss/fetch');
      }

      const response = await request(app).get('/api/rss/fetch');
      expect(response.status).toBe(429);
      expect(response.body.error).toContain('RSS');
    });

    it('should return RSS-specific error message', async () => {
      for (let i = 0; i < 31; i++) {
        await request(app).get('/api/rss/fetch');
      }

      const response = await request(app).get('/api/rss/fetch');
      expect(response.body.message).toContain('RSS feeds');
    });
  });

  describe('createCustomLimiter', () => {
    it('should create a custom rate limiter with specified options', () => {
      const customLimiter = createCustomLimiter({
        windowMs: 60000, // 1 minute
        max: 10
      });

      expect(customLimiter).toBeDefined();
      expect(typeof customLimiter).toBe('function');
    });

    it('should use custom limits', async () => {
      const app = express();
      const customLimiter = createCustomLimiter({
        windowMs: 60000,
        max: 3
      });

      app.use(customLimiter);
      app.get('/test', (req, res) => {
        res.json({ success: true });
      });

      // Make 3 requests (the limit)
      for (let i = 0; i < 3; i++) {
        const response = await request(app).get('/test');
        expect(response.status).toBe(200);
      }

      // 4th request should be rate limited
      const response = await request(app).get('/test');
      expect(response.status).toBe(429);
    });
  });

  describe('Rate Limiter Configuration', () => {
    it('should use IP address as default key', async () => {
      // Use a fresh app instance to avoid rate limit carryover
      const testLimiter = createCustomLimiter({ 
        windowMs: 60000, 
        max: 5,
        skipSuccessfulRequests: false 
      });
      const app = express();
      app.use(testLimiter);
      app.get('/test', (req, res) => {
        res.json({ ip: req.ip });
      });

      const response = await request(app).get('/test');
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('ip');
    });

    it('should include standard rate limit headers', async () => {
      const app = express();
      app.use(apiLimiter);
      app.get('/test', (req, res) => res.json({ ok: true }));

      const response = await request(app).get('/test');
      expect(response.headers['ratelimit-limit']).toBeDefined();
      expect(response.headers['ratelimit-remaining']).toBeDefined();
      expect(response.headers['ratelimit-reset']).toBeDefined();
    });

    it('should not include legacy X-RateLimit headers', async () => {
      const app = express();
      app.use(apiLimiter);
      app.get('/test', (req, res) => res.json({ ok: true }));

      const response = await request(app).get('/test');
      expect(response.headers['x-ratelimit-limit']).toBeUndefined();
      expect(response.headers['x-ratelimit-remaining']).toBeUndefined();
    });
  });
});
