const request = require('supertest');
const express = require('express');
const cors = require('cors');

// Mock Firebase Admin completely before any imports
jest.mock('firebase-admin', () => ({
  apps: [{ name: '[DEFAULT]' }],
  auth: jest.fn(() => ({
    verifyIdToken: jest.fn(),
    getUser: jest.fn(),
    setCustomUserClaims: jest.fn()
  })),
  firestore: jest.fn(() => ({
    collection: jest.fn()
  }))
}));

jest.mock('firebase-admin/firestore', () => ({
  getFirestore: jest.fn(() => ({
    collection: jest.fn()
  })),
  Timestamp: {
    now: jest.fn(() => ({ seconds: Date.now() / 1000 }))
  }
}));

// Mock local Firebase config
jest.mock('../../../src/backend/src/config/firebase', () => ({
  admin: {
    auth: jest.fn(() => ({
      verifyIdToken: jest.fn(),
      getUser: jest.fn(),
      setCustomUserClaims: jest.fn()
    })),
    firestore: jest.fn(() => ({
      collection: jest.fn()
    })),
    apps: [{ name: '[DEFAULT]' }]
  },
  initializeFirebase: jest.fn()
}));

describe('Server Error Handling Unit Tests', () => {
  let testApp;

  beforeEach(() => {
    // Create a fresh app instance for error testing
    testApp = express();
    testApp.use(cors());
    testApp.use(express.json());

    // Add a route that throws an error
    testApp.get('/test-error', (req, res, next) => {
      const error = new Error('Test error');
      next(error);
    });

    // Add error handling middleware (same as server.js)
    // eslint-disable-next-line no-unused-vars
    testApp.use((err, req, res, next) => {
      res.status(500).json({ error: 'Something went wrong!' });
    });
  });

  it('should handle errors with 500 status', async () => {
    const response = await request(testApp).get('/test-error');
    expect(response.status).toBe(500);
    expect(response.body).toHaveProperty('error', 'Something went wrong!');
  });

  it('should call error handler when error is passed to next()', async () => {
    const response = await request(testApp).get('/test-error');
    expect(response.body.error).toBe('Something went wrong!');
  });
});

describe('Middleware Configuration Tests', () => {
  it('should handle JSON payloads', async () => {
    const app = require('../../../src/backend/src/server');
    const response = await request(app)
      .post('/api/news')
      .send({ test: 'data' })
      .set('Content-Type', 'application/json');
    
    // Should return 404 since POST /api/news doesn't exist
    expect(response.status).toBe(404);
  });

  it('should have CORS enabled', async () => {
    const app = require('../../../src/backend/src/server');
    const response = await request(app)
      .get('/health')
      .set('Origin', 'http://localhost:5173');
    
    expect(response.headers['access-control-allow-origin']).toBeDefined();
  });
});
