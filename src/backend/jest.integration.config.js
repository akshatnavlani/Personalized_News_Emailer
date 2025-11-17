/**
 * Jest Configuration for Integration Tests
 * Focuses coverage on services with highest test coverage
 */

const baseConfig = require('./package.json').jest;

module.exports = {
  ...baseConfig,
  testMatch: [
    '<rootDir>/tests/backend/integration/**/*.test.js'
  ],
  collectCoverageFrom: [
    '<rootDir>/src/backend/src/services/newsAggregatorService.js',
    '<rootDir>/src/backend/src/services/preferenceSummaryService.js'
  ],
  coverageThreshold: {
    global: {
      statements: 75,
      branches: 75,
      functions: 75,
      lines: 75
    }
  }
};
