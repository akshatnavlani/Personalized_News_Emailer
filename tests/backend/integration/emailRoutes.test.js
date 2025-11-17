const request = require('supertest');
const express = require('express');
const emailRoutes = require('../../../src/backend/src/routes/emailRoutes');
const emailService = require('../../../src/backend/src/services/emailService');
const NewsAggregatorService = require('../../../src/backend/src/services/newsAggregatorService');

// Mock the services
jest.mock('../../../src/backend/src/services/emailService');
jest.mock('../../../src/backend/src/services/newsAggregatorService');

describe('Email Routes - Integration Tests', () => {
  let app;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use('/api/email', emailRoutes);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/email/test', () => {
    test('should send test email successfully', async () => {
      emailService.sendTestEmail.mockResolvedValue({
        success: true,
        messageId: 'test-id'
      });

      const response = await request(app)
        .post('/api/email/test')
        .send({ email: 'test@example.com' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Test email sent successfully');
      expect(emailService.sendTestEmail).toHaveBeenCalledWith('test@example.com');
    });

    test('should return 400 for missing email', async () => {
      const response = await request(app)
        .post('/api/email/test')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Email address is required');
    });

    test('should return 400 for invalid email format', async () => {
      const response = await request(app)
        .post('/api/email/test')
        .send({ email: 'invalid-email' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invalid email address');
    });

    test('should handle service errors', async () => {
      emailService.sendTestEmail.mockRejectedValue(new Error('Service error'));

      const response = await request(app)
        .post('/api/email/test')
        .send({ email: 'test@example.com' })
        .expect(500);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/email/verify', () => {
    test('should verify email service connection', async () => {
      emailService.verifyConnection.mockResolvedValue(true);
      process.env.EMAIL_USER = 'test@example.com';
      process.env.EMAIL_PASSWORD = 'password';

      const response = await request(app)
        .get('/api/email/verify')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('connected and ready');
      expect(emailService.verifyConnection).toHaveBeenCalled();

      delete process.env.EMAIL_USER;
      delete process.env.EMAIL_PASSWORD;
    });

    test('should handle connection failure', async () => {
      emailService.verifyConnection.mockResolvedValue(false);

      const response = await request(app)
        .get('/api/email/verify')
        .expect(500);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/email/welcome', () => {
    test('should send welcome email successfully', async () => {
      const user = {
        email: 'user@example.com',
        displayName: 'Test User'
      };

      emailService.sendWelcomeEmail.mockResolvedValue({
        success: true,
        messageId: 'welcome-id'
      });

      const response = await request(app)
        .post('/api/email/welcome')
        .send({ user })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(emailService.sendWelcomeEmail).toHaveBeenCalledWith(user);
    });

    test('should return 400 for missing user', async () => {
      const response = await request(app)
        .post('/api/email/welcome')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('User object with email is required');
    });
  });

  describe('POST /api/email/digest', () => {
    // Note: Full email service integration is tested in E2E tests.
    // These integration tests focus on route validation and mocked service interactions.

    test('should return 400 for missing email', async () => {
      const response = await request(app)
        .post('/api/email/digest')
        .send({
          preferences: { categories: ['tech'] }
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Email address is required');
    });

    test('should return 400 for missing categories', async () => {
      const response = await request(app)
        .post('/api/email/digest')
        .send({
          email: 'user@example.com',
          preferences: { categories: [] }
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('at least one category is required');
    });
  });
});
