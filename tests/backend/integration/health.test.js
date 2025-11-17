const request = require('supertest');

// Mock Firebase Admin to prevent initialization errors
jest.mock('firebase-admin', () => ({
  apps: [{ name: '[DEFAULT]' }],
  auth: jest.fn(() => ({
    verifyIdToken: jest.fn()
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

const app = require('../../../src/backend/src/server');

describe('Health Check API Integration Tests', () => {
  it('GET /health should return 200', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status', 'ok');
  });

  it('GET /health should return timestamp', async () => {
    const response = await request(app).get('/health');
    expect(response.body).toHaveProperty('timestamp');
    expect(typeof response.body.timestamp).toBe('number');
  });

  it('GET /health should return service name', async () => {
    const response = await request(app).get('/health');
    expect(response.body).toHaveProperty('service', 'Personalized News Emailer API');
  });
});

describe('News API Integration Tests', () => {
  it('GET /api/news should return 200', async () => {
    const response = await request(app).get('/api/news');
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('message');
    expect(response.body).toHaveProperty('data');
  });

  it('GET /api/news should return empty array', async () => {
    const response = await request(app).get('/api/news');
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data.length).toBe(0);
  });
});

describe('Error Handling Tests', () => {
  it('GET /non-existent-route should return 404', async () => {
    const response = await request(app).get('/non-existent-route');
    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error', 'Route not found');
  });

  it('POST /non-existent-route should return 404', async () => {
    const response = await request(app)
      .post('/non-existent-route')
      .set('Content-Type', 'application/json')
      .send({});
    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error');
  });

  it('should handle server errors with 500 status', async () => {
    const response = await request(app).get('/api/test-error');
    expect(response.status).toBe(500);
    expect(response.body).toHaveProperty('error', 'Something went wrong!');
  });
});