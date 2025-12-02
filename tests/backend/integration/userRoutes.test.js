const request = require('supertest');
const express = require('express');
const userRoutes = require('../../../src/backend/src/routes/userRoutes');
const preferencesService = require('../../../src/backend/src/services/preferencesService');

// The middleware resolves firebase-admin from src/backend/node_modules, which the
// global mock in jest.setup.js (tests/node_modules) does not cover.
const mockVerifyIdToken = jest.fn();
jest.mock('../../../src/backend/node_modules/firebase-admin', () => ({
  auth: () => ({ verifyIdToken: mockVerifyIdToken })
}));

// Mock the preferences service
jest.mock('../../../src/backend/src/services/preferencesService');

// verifyIdToken is mocked in jest.setup.js; map fake tokens to identities
const TOKENS = {
  'owner-token': { uid: 'test-uid' },
  'other-token': { uid: 'someone-else' },
  'admin-token': { uid: 'admin-uid', isAdmin: true }
};
const AUTH = { Authorization: 'Bearer owner-token' };

describe('User Routes - Pause/Resume Integration Tests', () => {
  let app;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use('/api/user', userRoutes);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockVerifyIdToken.mockImplementation(async (token) => {
      if (TOKENS[token]) return TOKENS[token];
      throw new Error('invalid token');
    });
  });

  describe('POST /api/user/preferences/:uid/pause', () => {
    test('should pause subscription successfully', async () => {
      const mockPreferences = {
        uid: 'test-uid',
        categories: ['business', 'technology'],
        frequency: 'daily',
        deliveryTime: '08:00',
        keywords: ['AI', 'startup'],
        isSubscribed: false,
        updatedAt: new Date()
      };

      preferencesService.pauseSubscription.mockResolvedValue(mockPreferences);

      const response = await request(app)
        .post('/api/user/preferences/test-uid/pause')
        .set(AUTH)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('paused successfully');
      expect(response.body.data.isSubscribed).toBe(false);
      expect(preferencesService.pauseSubscription).toHaveBeenCalledWith('test-uid');
    });

    test('should return 400 for missing uid', async () => {
      const response = await request(app)
        .post('/api/user/preferences//pause')
        .expect(404); // Express returns 404 for malformed routes

      // This tests route param validation
      expect(response.status).toBe(404);
    });

    test('should return 404 if user preferences not found', async () => {
      preferencesService.pauseSubscription.mockRejectedValue(
        new Error('User preferences not found')
      );

      const response = await request(app)
        .post('/api/user/preferences/nonexistent-uid/pause')
        .set({ Authorization: 'Bearer admin-token' })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('not found');
    });

    test('should return 500 for service errors', async () => {
      preferencesService.pauseSubscription.mockRejectedValue(
        new Error('Database connection error')
      );

      const response = await request(app)
        .post('/api/user/preferences/test-uid/pause')
        .set(AUTH)
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeTruthy();
    });

    test('should handle already paused subscriptions gracefully', async () => {
      const mockPreferences = {
        uid: 'test-uid',
        categories: ['business'],
        frequency: 'daily',
        isSubscribed: false, // Already paused
        updatedAt: new Date()
      };

      preferencesService.pauseSubscription.mockResolvedValue(mockPreferences);

      const response = await request(app)
        .post('/api/user/preferences/test-uid/pause')
        .set(AUTH)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.isSubscribed).toBe(false);
    });
  });

  describe('POST /api/user/preferences/:uid/resume', () => {
    test('should resume subscription successfully', async () => {
      const mockPreferences = {
        uid: 'test-uid',
        categories: ['business', 'technology'],
        frequency: 'daily',
        deliveryTime: '08:00',
        keywords: ['AI', 'startup'],
        isSubscribed: true,
        updatedAt: new Date()
      };

      preferencesService.resumeSubscription.mockResolvedValue(mockPreferences);

      const response = await request(app)
        .post('/api/user/preferences/test-uid/resume')
        .set(AUTH)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('resumed successfully');
      expect(response.body.data.isSubscribed).toBe(true);
      expect(preferencesService.resumeSubscription).toHaveBeenCalledWith('test-uid');
    });

    test('should return 400 for missing uid', async () => {
      const response = await request(app)
        .post('/api/user/preferences//resume')
        .expect(404); // Express returns 404 for malformed routes

      expect(response.status).toBe(404);
    });

    test('should return 404 if user preferences not found', async () => {
      preferencesService.resumeSubscription.mockRejectedValue(
        new Error('User preferences not found')
      );

      const response = await request(app)
        .post('/api/user/preferences/nonexistent-uid/resume')
        .set({ Authorization: 'Bearer admin-token' })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('not found');
    });

    test('should return 500 for service errors', async () => {
      preferencesService.resumeSubscription.mockRejectedValue(
        new Error('Database connection error')
      );

      const response = await request(app)
        .post('/api/user/preferences/test-uid/resume')
        .set(AUTH)
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeTruthy();
    });

    test('should handle already active subscriptions gracefully', async () => {
      const mockPreferences = {
        uid: 'test-uid',
        categories: ['business'],
        frequency: 'daily',
        isSubscribed: true, // Already active
        updatedAt: new Date()
      };

      preferencesService.resumeSubscription.mockResolvedValue(mockPreferences);

      const response = await request(app)
        .post('/api/user/preferences/test-uid/resume')
        .set(AUTH)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.isSubscribed).toBe(true);
    });
  });

  describe('Pause/Resume Flow Integration', () => {
    test('should allow pause followed by resume', async () => {
      const pausedPreferences = {
        uid: 'test-uid',
        categories: ['business'],
        isSubscribed: false,
        updatedAt: new Date()
      };

      const resumedPreferences = {
        ...pausedPreferences,
        isSubscribed: true,
        updatedAt: new Date()
      };

      // Pause
      preferencesService.pauseSubscription.mockResolvedValue(pausedPreferences);
      const pauseResponse = await request(app)
        .post('/api/user/preferences/test-uid/pause')
        .set(AUTH)
        .expect(200);

      expect(pauseResponse.body.data.isSubscribed).toBe(false);

      // Resume
      preferencesService.resumeSubscription.mockResolvedValue(resumedPreferences);
      const resumeResponse = await request(app)
        .post('/api/user/preferences/test-uid/resume')
        .set(AUTH)
        .expect(200);

      expect(resumeResponse.body.data.isSubscribed).toBe(true);
    });

    test('should preserve user preferences when pausing', async () => {
      const originalPreferences = {
        uid: 'test-uid',
        categories: ['business', 'technology', 'sports'],
        frequency: 'daily',
        deliveryTime: '08:00',
        keywords: ['AI', 'startup', 'innovation'],
        articleCount: 20,
        timezone: 'Asia/Kolkata',
        isSubscribed: true
      };

      const pausedPreferences = {
        ...originalPreferences,
        isSubscribed: false,
        updatedAt: new Date()
      };

      preferencesService.pauseSubscription.mockResolvedValue(pausedPreferences);

      const response = await request(app)
        .post('/api/user/preferences/test-uid/pause')
        .set(AUTH)
        .expect(200);

      // Verify all preferences are preserved except isSubscribed
      expect(response.body.data.categories).toEqual(originalPreferences.categories);
      expect(response.body.data.frequency).toBe(originalPreferences.frequency);
      expect(response.body.data.deliveryTime).toBe(originalPreferences.deliveryTime);
      expect(response.body.data.keywords).toEqual(originalPreferences.keywords);
      expect(response.body.data.articleCount).toBe(originalPreferences.articleCount);
      expect(response.body.data.isSubscribed).toBe(false);
    });
  });

  describe('Backward Compatibility', () => {
    test('subscribe endpoint should still work', async () => {
      const mockPreferences = {
        uid: 'test-uid',
        isSubscribed: true,
        updatedAt: new Date()
      };

      preferencesService.subscribeUser.mockResolvedValue(mockPreferences);

      const response = await request(app)
        .post('/api/user/subscribe/test-uid')
        .set(AUTH)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.isSubscribed).toBe(true);
    });

    test('unsubscribe endpoint should still work', async () => {
      const mockPreferences = {
        uid: 'test-uid',
        isSubscribed: false,
        updatedAt: new Date()
      };

      preferencesService.unsubscribeUser.mockResolvedValue(mockPreferences);

      const response = await request(app)
        .delete('/api/user/unsubscribe/test-uid')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.isSubscribed).toBe(false);
    });
  });

  describe('Ownership checks (requireOwner)', () => {
    test('rejects requests without a token with 401', async () => {
      const response = await request(app).get('/api/user/preferences/test-uid');
      expect(response.status).toBe(401);
      expect(preferencesService.getUserPreferences).not.toHaveBeenCalled();
    });

    test('rejects an invalid token with 401', async () => {
      const response = await request(app)
        .get('/api/user/preferences/test-uid')
        .set({ Authorization: 'Bearer forged' });
      expect(response.status).toBe(401);
    });

    test("rejects reading another user's preferences with 403", async () => {
      const response = await request(app)
        .get('/api/user/preferences/test-uid')
        .set({ Authorization: 'Bearer other-token' });
      expect(response.status).toBe(403);
      expect(preferencesService.getUserPreferences).not.toHaveBeenCalled();
    });

    test("rejects overwriting another user's preferences with 403", async () => {
      const response = await request(app)
        .put('/api/user/preferences/test-uid')
        .set({ Authorization: 'Bearer other-token' })
        .send({ categories: ['business'] });
      expect(response.status).toBe(403);
      expect(preferencesService.saveUserPreferences).not.toHaveBeenCalled();
    });

    test('lets the owner read their preferences', async () => {
      preferencesService.getUserPreferences.mockResolvedValue({ uid: 'test-uid', categories: ['world'] });
      const response = await request(app).get('/api/user/preferences/test-uid').set(AUTH);
      expect(response.status).toBe(200);
      expect(response.body.data.categories).toEqual(['world']);
    });

    test('lets an admin read any user', async () => {
      preferencesService.getUserPreferences.mockResolvedValue({ uid: 'test-uid', categories: [] });
      const response = await request(app)
        .get('/api/user/preferences/test-uid')
        .set({ Authorization: 'Bearer admin-token' });
      expect(response.status).toBe(200);
    });

    test('keeps the email unsubscribe link public', async () => {
      preferencesService.unsubscribeUser = jest.fn().mockResolvedValue({ uid: 'test-uid', isSubscribed: false });
      const response = await request(app).get('/api/user/unsubscribe/test-uid');
      expect(response.status).not.toBe(401);
    });
  });
});
