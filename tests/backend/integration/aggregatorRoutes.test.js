const request = require('supertest');
const express = require('express');
const aggregatorRoutes = require('../../../src/backend/src/routes/aggregatorRoutes');
const rssService = require('../../../src/backend/src/services/rssService');

// Mock the RSS service (the underlying dependency)
jest.mock('../../../src/backend/src/services/rssService');

describe('Aggregator Routes - Integration Tests', () => {
  let app;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use('/api/aggregator', aggregatorRoutes);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/aggregator/test', () => {
    // Note: Full RSS feed integration is covered in E2E tests.
    // Integration tests focus on route validation and error handling.
  });

  describe('POST /api/aggregator/fetch', () => {
    test('should return 400 for missing categories', async () => {
      const response = await request(app)
        .post('/api/aggregator/fetch')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Categories array is required');
    });

    test('should return 400 for empty categories array', async () => {
      const response = await request(app)
        .post('/api/aggregator/fetch')
        .send({ categories: [] })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/aggregator/preview', () => {
    test('should return 400 for missing categories', async () => {
      const response = await request(app)
        .get('/api/aggregator/preview')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Categories query parameter is required');
    });
  });
});
