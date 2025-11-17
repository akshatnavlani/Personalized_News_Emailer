/**
 * Firebase Admin SDK Configuration
 * Initializes Firebase Admin for Firestore access
 */

// In test environment, don't import real firebase-admin
let admin;
if (process.env.NODE_ENV === 'test') {
  // Export a mock admin object for tests
  admin = {
    auth: () => ({}),
    firestore: () => ({}),
    apps: [],
    app: () => ({}),
    credential: { cert: () => ({}) }
  };
} else {
  admin = require('firebase-admin');
}

/**
 * Initialize Firebase Admin SDK
 * Uses environment variables for credentials
 */
function initializeFirebase() {
  // Skip initialization in test environment
  if (process.env.NODE_ENV === 'test') {
    return null;
  }

  // Check if already initialized
  if (admin.apps.length > 0) {
    return admin.app();
  }

  // Check for environment variables
  const hasFirebaseConfig = 
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_PRIVATE_KEY &&
    process.env.FIREBASE_CLIENT_EMAIL;

  if (!hasFirebaseConfig) {
    console.warn('⚠️  No Firebase credentials found in .env file');
    console.warn('⚠️  Running with mock Firestore (RSS-only mode)');
    console.warn('📝 To enable database features, add Firebase credentials to .env:');
    console.warn('   - FIREBASE_PROJECT_ID');
    console.warn('   - FIREBASE_PRIVATE_KEY');
    console.warn('   - FIREBASE_CLIENT_EMAIL');
    console.warn('   See .env.example for reference.\n');
    
    // Initialize with mock credentials for RSS-only mode
    try {
      const app = admin.initializeApp({
        projectId: 'demo-project',
      });
      console.log('✅ Running in RSS-only mode (no database)');
      return app;
    } catch (error) {
      console.error('❌ Failed to initialize Firebase in mock mode:', error.message);
      throw error;
    }
  }

  try {
    // Initialize Firebase Admin with real credentials
    const app = admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      }),
      projectId: process.env.FIREBASE_PROJECT_ID,
    });

    console.log('✅ Firebase Admin SDK initialized successfully');
    console.log(`📊 Project: ${process.env.FIREBASE_PROJECT_ID}`);
    return app;
  } catch (error) {
    console.error('❌ Failed to initialize Firebase Admin SDK:', error.message);
    throw error;
  }
}

// Initialize Firebase on module load
initializeFirebase();

// Export both the initialization function and admin instance
module.exports = { admin, initializeFirebase };
