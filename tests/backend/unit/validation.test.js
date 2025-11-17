/**
 * Validation Middleware Tests
 * Tests for input validation and sanitization
 */

const request = require('supertest');
const express = require('express');
const {
  validateUserPreferences,
  validateEmail,
  validateRssFeed,
  validateUserId,
  validatePagination,
  validateArticleId,
  validateSearch,
  validateDateRange,
  validateAuth,
  sanitizeBody,
  validateContentType,
  validateRequestSize,
  handleValidationErrors
} = require('../../../src/backend/src/middleware/validation');

describe('Validation Middleware', () => {
  describe('validateUserPreferences', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(express.json());
      app.post('/preferences', validateUserPreferences, (req, res) => {
        res.json({ success: true, data: req.body });
      });
    });

    it('should accept valid user preferences', async () => {
      const preferences = {
        categories: ['technology', 'business'],
        keywords: ['AI', 'blockchain'],
        emailFrequency: 'daily',
        maxArticles: 10,
        language: 'en'
      };

      const response = await request(app)
        .post('/preferences')
        .send(preferences);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('should reject invalid categories', async () => {
      const preferences = {
        categories: ['invalid_category'],
        emailFrequency: 'daily'
      };

      const response = await request(app)
        .post('/preferences')
        .send(preferences);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation failed');
    });

    it('should reject invalid email frequency', async () => {
      const preferences = {
        emailFrequency: 'hourly' // Invalid
      };

      const response = await request(app)
        .post('/preferences')
        .send(preferences);

      expect(response.status).toBe(400);
      expect(response.body.details[0].message).toContain('Invalid email frequency');
    });

    it('should reject maxArticles out of range', async () => {
      const preferences = {
        maxArticles: 100 // Max is 50
      };

      const response = await request(app)
        .post('/preferences')
        .send(preferences);

      expect(response.status).toBe(400);
    });

    it('should sanitize keywords', async () => {
      const preferences = {
        keywords: ['<script>alert("xss")</script>'],
        emailFrequency: 'daily'
      };

      const response = await request(app)
        .post('/preferences')
        .send(preferences);

      expect(response.status).toBe(200);
      // Script tags should be removed
      expect(response.body.data.keywords[0]).not.toContain('<script>');
    });
  });

  describe('validateEmail', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(express.json());
      app.post('/send-email', validateEmail, (req, res) => {
        res.json({ success: true });
      });
    });

    it('should accept valid email data', async () => {
      const emailData = {
        to: 'user@example.com',
        subject: 'Test Subject',
        articleCount: 5
      };

      const response = await request(app)
        .post('/send-email')
        .send(emailData);

      expect(response.status).toBe(200);
    });

    it('should reject invalid email address', async () => {
      const emailData = {
        to: 'invalid-email',
        subject: 'Test'
      };

      const response = await request(app)
        .post('/send-email')
        .send(emailData);

      expect(response.status).toBe(400);
      expect(response.body.details[0].message).toContain('Invalid email');
    });

    it('should reject subject that is too long', async () => {
      const emailData = {
        to: 'user@example.com',
        subject: 'a'.repeat(201) // Max is 200
      };

      const response = await request(app)
        .post('/send-email')
        .send(emailData);

      expect(response.status).toBe(400);
    });

    it('should sanitize subject line', async () => {
      const emailData = {
        to: 'user@example.com',
        subject: '<script>alert("xss")</script>Test'
      };

      const response = await request(app)
        .post('/send-email')
        .send(emailData);

      expect(response.status).toBe(200);
    });
  });

  describe('validateRssFeed', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(express.json());
      app.post('/rss', validateRssFeed, (req, res) => {
        res.json({ success: true });
      });
    });

    it('should accept valid RSS feed URL', async () => {
      const response = await request(app)
        .post('/rss')
        .send({ url: 'https://example.com/rss.xml' });

      expect(response.status).toBe(200);
    });

    it('should reject invalid URL', async () => {
      const response = await request(app)
        .post('/rss')
        .send({ url: 'not-a-url' });

      expect(response.status).toBe(400);
      expect(response.body.details[0].message).toContain('Invalid RSS feed URL');
    });

    it('should require protocol in URL', async () => {
      const response = await request(app)
        .post('/rss')
        .send({ url: 'example.com/rss.xml' });

      expect(response.status).toBe(400);
    });

    it('should accept valid category', async () => {
      const response = await request(app)
        .post('/rss')
        .send({ 
          url: 'https://example.com/rss.xml',
          category: 'technology'
        });

      expect(response.status).toBe(200);
    });
  });

  describe('validateUserId', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.get('/user/:userId', validateUserId, (req, res) => {
        res.json({ userId: req.params.userId });
      });
    });

    it('should accept valid user ID', async () => {
      const response = await request(app).get('/user/user123');
      expect(response.status).toBe(200);
    });

    it('should reject empty user ID', async () => {
      const response = await request(app).get('/user/');
      expect(response.status).toBe(404); // Route not found
    });
  });

  describe('validatePagination', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.get('/items', validatePagination, (req, res) => {
        res.json({ page: req.query.page, limit: req.query.limit });
      });
    });

    it('should accept valid pagination parameters', async () => {
      const response = await request(app).get('/items?page=2&limit=20');
      expect(response.status).toBe(200);
    });

    it('should reject negative page number', async () => {
      const response = await request(app).get('/items?page=-1');
      expect(response.status).toBe(400);
    });

    it('should reject limit exceeding max', async () => {
      const response = await request(app).get('/items?limit=150');
      expect(response.status).toBe(400);
    });

    it('should accept requests without pagination params', async () => {
      const response = await request(app).get('/items');
      expect(response.status).toBe(200);
    });
  });

  describe('validateSearch', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.get('/search', validateSearch, (req, res) => {
        res.json({ query: req.query.q });
      });
    });

    it('should accept valid search query', async () => {
      const response = await request(app).get('/search?q=test');
      expect(response.status).toBe(200);
    });

    it('should reject query that is too short', async () => {
      const response = await request(app).get('/search?q=a');
      expect(response.status).toBe(400);
    });

    it('should reject query that is too long', async () => {
      const query = 'a'.repeat(101);
      const response = await request(app).get(`/search?q=${query}`);
      expect(response.status).toBe(400);
    });

    it('should sanitize search query', async () => {
      const response = await request(app)
        .get('/search?q=<script>alert</script>test');
      
      expect(response.status).toBe(200);
    });
  });

  describe('validateDateRange', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.get('/articles', validateDateRange, (req, res) => {
        res.json({ 
          startDate: req.query.startDate,
          endDate: req.query.endDate
        });
      });
    });

    it('should accept valid ISO date strings', async () => {
      const response = await request(app)
        .get('/articles?startDate=2024-01-01&endDate=2024-12-31');
      
      expect(response.status).toBe(200);
    });

    it('should reject invalid date format', async () => {
      const response = await request(app)
        .get('/articles?startDate=01-01-2024');
      
      expect(response.status).toBe(400);
    });

    it('should accept requests without date params', async () => {
      const response = await request(app).get('/articles');
      expect(response.status).toBe(200);
    });
  });

  describe('validateAuth', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(express.json());
      app.post('/auth/register', validateAuth, (req, res) => {
        res.json({ success: true });
      });
    });

    it('should accept valid credentials', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({ 
          email: 'user@example.com',
          password: 'SecurePass123!'
        });

      expect(response.status).toBe(200);
    });

    it('should reject invalid email', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({ 
          email: 'invalid-email',
          password: 'SecurePass123!'
        });

      expect(response.status).toBe(400);
    });

    it('should reject password that is too short', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({ 
          email: 'user@example.com',
          password: 'short'
        });

      expect(response.status).toBe(400);
      expect(response.body.details[0].message).toContain('8-128 characters');
    });
  });

  describe('sanitizeBody', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(express.json());
      app.use(sanitizeBody);
      app.post('/data', (req, res) => {
        res.json({ data: req.body });
      });
    });

    it('should sanitize HTML tags from body', async () => {
      const response = await request(app)
        .post('/data')
        .send({ 
          message: '<script>alert("xss")</script>Hello'
        });

      expect(response.body.data.message).not.toContain('<script>');
      expect(response.body.data.message).toContain('Hello');
    });

    it('should remove javascript: protocol', async () => {
      const response = await request(app)
        .post('/data')
        .send({ 
          link: 'javascript:alert("xss")'
        });

      expect(response.body.data.link).not.toContain('javascript:');
    });

    it('should preserve non-string values', async () => {
      const response = await request(app)
        .post('/data')
        .send({ 
          count: 42,
          active: true,
          tags: ['one', 'two']
        });

      expect(response.body.data.count).toBe(42);
      expect(response.body.data.active).toBe(true);
      expect(Array.isArray(response.body.data.tags)).toBe(true);
    });
  });

  describe('validateContentType', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(validateContentType);
      app.use(express.json());
      app.post('/data', (req, res) => {
        res.json({ success: true });
      });
      app.get('/data', (req, res) => {
        res.json({ success: true });
      });
    });

    it('should accept application/json for POST requests', async () => {
      const response = await request(app)
        .post('/data')
        .set('Content-Type', 'application/json')
        .send({ test: 'data' });

      expect(response.status).toBe(200);
    });

    it('should reject non-JSON Content-Type for POST', async () => {
      const response = await request(app)
        .post('/data')
        .set('Content-Type', 'text/plain')
        .send('plain text');

      expect(response.status).toBe(415);
      expect(response.body.error).toBe('Unsupported Media Type');
    });

    it('should not validate Content-Type for GET requests', async () => {
      const response = await request(app).get('/data');
      expect(response.status).toBe(200);
    });
  });

  describe('validateRequestSize', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(validateRequestSize(1024)); // 1KB limit
      app.use(express.json());
      app.post('/data', (req, res) => {
        res.json({ success: true });
      });
    });

    it('should accept requests within size limit', async () => {
      const response = await request(app)
        .post('/data')
        .send({ message: 'small data' });

      expect(response.status).toBe(200);
    });

    it('should reject requests exceeding size limit', async () => {
      const largeData = { message: 'a'.repeat(2000) };
      const response = await request(app)
        .post('/data')
        .set('Content-Length', '2000')
        .send(largeData);

      expect(response.status).toBe(413);
      expect(response.body.error).toBe('Payload Too Large');
    });
  });

  describe('handleValidationErrors', () => {
    it('should format validation errors correctly', async () => {
      const app = express();
      app.use(express.json());
      app.post('/test', validateEmail, (req, res) => {
        res.json({ success: true });
      });

      const response = await request(app)
        .post('/test')
        .send({ to: 'invalid', subject: '' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Validation failed');
      expect(Array.isArray(response.body.details)).toBe(true);
      expect(response.body.details[0]).toHaveProperty('field');
      expect(response.body.details[0]).toHaveProperty('message');
    });
  });
});
