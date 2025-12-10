/**
 * Jest config for integration tests that run against the Firebase
 * emulators (real firebase-admin SDK, no mocks).
 *
 *   cd tests && npm run emulators          # terminal 1
 *   cd src/backend && npm run test:emulator  # terminal 2
 *
 * CI runs it inside `firebase emulators:exec`.
 */
const baseConfig = require('./package.json').jest;

module.exports = {
  ...baseConfig,
  setupFiles: ['<rootDir>/tests/backend/emulator/setup.js'],
  testMatch: ['<rootDir>/tests/backend/emulator/**/*.test.js'],
  testPathIgnorePatterns: ['/node_modules/'],
  testTimeout: 20000
};
