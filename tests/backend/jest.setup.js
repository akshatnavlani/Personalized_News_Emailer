/**
 * Jest Setup File for Backend Tests
 * 
 * This file runs before all tests to set up global mocks and configuration.
 * It ensures Firebase Admin SDK is properly mocked to prevent initialization errors.
 */

// Set NODE_ENV to test before any imports
process.env.NODE_ENV = 'test';

// Mock Firebase Admin SDK globally before any modules are loaded
jest.mock('firebase-admin', () => {
  const mockAuth = {
    getUser: jest.fn(),
    updateUser: jest.fn(),
    setCustomUserClaims: jest.fn(),
    deleteUser: jest.fn(),
    createUser: jest.fn(),
    verifyIdToken: jest.fn()
  };

  const mockFirestore = {
    collection: jest.fn(() => ({
      doc: jest.fn(() => ({
        get: jest.fn(),
        set: jest.fn(),
        update: jest.fn(),
        delete: jest.fn()
      })),
      add: jest.fn(),
      where: jest.fn(() => ({
        get: jest.fn(),
        where: jest.fn(),
        orderBy: jest.fn(),
        limit: jest.fn(),
        count: jest.fn(() => ({
          get: jest.fn()
        }))
      })),
      orderBy: jest.fn(() => ({
        limit: jest.fn(),
        offset: jest.fn(),
        get: jest.fn()
      })),
      get: jest.fn(),
      count: jest.fn(() => ({
        get: jest.fn()
      }))
    }))
  };

  const mockApp = {
    name: '[DEFAULT]',
    options: {},
    auth: () => mockAuth,
    firestore: () => mockFirestore
  };

  return {
    // Mock the apps array to indicate Firebase is initialized
    apps: [mockApp],
    
    // Mock app() to return the default app
    app: jest.fn(() => mockApp),
    
    // Mock initializeApp
    initializeApp: jest.fn(() => mockApp),
    
    // Mock auth() to return mock auth service
    auth: jest.fn(() => mockAuth),
    
    // Mock firestore() to return mock firestore service
    firestore: jest.fn(() => mockFirestore),
    
    // Mock FieldValue
    FieldValue: {
      serverTimestamp: jest.fn(() => new Date('2024-01-01T00:00:00Z')),
      increment: jest.fn((n) => n),
      arrayUnion: jest.fn((...elements) => elements),
      arrayRemove: jest.fn((...elements) => elements),
      delete: jest.fn()
    },
    
    // Mock credential
    credential: {
      cert: jest.fn(() => ({})),
      applicationDefault: jest.fn(() => ({})),
      refreshToken: jest.fn(() => ({}))
    }
  };
});

// Mock firebase-admin/app module
jest.mock('firebase-admin/app', () => ({
  getApps: jest.fn(() => [{ name: '[DEFAULT]' }]),
  getApp: jest.fn(() => ({ name: '[DEFAULT]' })),
  initializeApp: jest.fn(() => ({ name: '[DEFAULT]' })),
  deleteApp: jest.fn()
}));

// Mock firebase-admin/firestore module
jest.mock('firebase-admin/firestore', () => ({
  getFirestore: jest.fn(() => ({
    collection: jest.fn(() => ({
      doc: jest.fn(),
      add: jest.fn(),
      where: jest.fn(),
      get: jest.fn()
    }))
  })),
  Timestamp: {
    now: jest.fn(() => ({ seconds: Date.now() / 1000, nanoseconds: 0 })),
    fromDate: jest.fn((date) => ({ seconds: date.getTime() / 1000, nanoseconds: 0 }))
  },
  FieldValue: {
    serverTimestamp: jest.fn(() => new Date('2024-01-01T00:00:00Z')),
    increment: jest.fn((n) => n),
    arrayUnion: jest.fn((...elements) => elements),
    arrayRemove: jest.fn((...elements) => elements),
    delete: jest.fn()
  }
}));

console.log('✅ Jest setup complete - Firebase Admin mocked globally');
