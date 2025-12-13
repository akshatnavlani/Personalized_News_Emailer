/**
 * Whole-backend coverage: unit + integration (mocked firebase-admin) and the
 * emulator suite (real SDK), measured over every file in src/ rather than a
 * hand-picked list. Needs the emulators running.
 *
 *   npm run test:coverage:all
 */
const base = require('./package.json').jest;
const emulator = require('./jest.emulator.config');

module.exports = {
  rootDir: base.rootDir,
  coverageDirectory: '<rootDir>/coverage/backend-all',
  collectCoverageFrom: ['<rootDir>/src/backend/src/**/*.js'],
  coverageReporters: ['text-summary', 'json-summary', 'lcov'],
  testTimeout: 30000, // global in multi-project mode; emulator calls are slower under load
  projects: [
    { ...base, displayName: 'unit+integration', testMatch: ['<rootDir>/tests/backend/unit/**/*.test.js', '<rootDir>/tests/backend/integration/**/*.test.js'] },
    { ...emulator, displayName: 'emulator' }
  ]
};
