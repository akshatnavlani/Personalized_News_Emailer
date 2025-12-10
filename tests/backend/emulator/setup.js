/**
 * Setup for emulator-backed integration tests.
 *
 * Unlike tests/backend/jest.setup.js this does NOT mock firebase-admin:
 * the real SDK talks to the local Firebase Auth and Firestore emulators
 * (start them with `npm run emulators` in tests/). Nothing reaches a real
 * Firebase project: the project id is a demo-* id, which the emulators
 * treat as offline-only.
 */
process.env.NODE_ENV = 'test';
process.env.GCLOUD_PROJECT = process.env.GCLOUD_PROJECT || 'demo-news-emailer';
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';

const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT });
}
