/**
 * Jest configuration for backend integration tests (firebase-admin mocked).
 * Coverage is measured over all of src/ (inherited from package.json);
 * `npm run test:coverage:all` gives the combined whole-backend number.
 */

const baseConfig = require('./package.json').jest;

module.exports = {
  ...baseConfig,
  testMatch: [
    '<rootDir>/tests/backend/integration/**/*.test.js'
  ]
};
