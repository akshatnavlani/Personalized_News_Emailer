// Avoid statically importing firebase submodules so test runners can mock
// 'firebase/*' before the real SDK is loaded. Use dynamic imports at runtime
// (top-level await is supported in this ESM project) and only initialize
// the SDK in non-test environments.
const isTest = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.MODE === 'test')
  || (typeof globalThis !== 'undefined' && globalThis.process && globalThis.process.env && globalThis.process.env.NODE_ENV === 'test')
  || !!globalThis.__vitest__;

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

let app = null;
let auth = null;
let db = null;
let analytics = null;

if (!isTest) {
  // Dynamically import firebase modules only when not running tests
  try {
    const { initializeApp } = await import('firebase/app');
    const authModule = await import('firebase/auth');
    const firestoreModule = await import('firebase/firestore');
    const analyticsModule = await import('firebase/analytics');

    const useEmulator = import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true';

    app = initializeApp(firebaseConfig);
    auth = authModule.getAuth(app);
    db = firestoreModule.getFirestore(app);

    if (useEmulator) {
      // Local development without real keys: talk to `firebase emulators:start`
      authModule.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      firestoreModule.connectFirestoreEmulator(db, '127.0.0.1', 8080);
    }

    // Analytics only makes sense against a real project with a measurement id
    analytics = typeof window !== 'undefined' && !useEmulator && firebaseConfig.measurementId
      ? analyticsModule.getAnalytics(app)
      : null;

    // Set persistence to local (survives browser restarts)
    authModule.setPersistence(auth, authModule.browserLocalPersistence).catch((error) => {
      console.error('Error setting persistence:', error);
    });
  } catch (err) {
    console.error('Failed to initialize Firebase SDK:', err);
    // Fall back to nulls; app may still work for limited scenarios
    app = null;
    auth = null;
    db = null;
    analytics = null;
  }
} else {
  // Test environment: export light-weight objects so tests that import
  // `db` or `auth` don't cause runtime failures.
  app = null;
  auth = {};
  db = {};
  analytics = null;
}

export { auth, db, analytics };
export default app;
