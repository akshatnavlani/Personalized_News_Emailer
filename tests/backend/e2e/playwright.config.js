// Backend E2E test configuration for API testing
const { defineConfig } = require('@playwright/test');
const path = require('path');

module.exports = defineConfig({
  testDir: __dirname,
  testMatch: '**/*.spec.js',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30000,
  expect: {
    timeout: 5000
  },
  reporter: [
    ['html', { outputFolder: path.join(__dirname, '../../../playwright-report') }],
    ['json', { outputFile: path.join(__dirname, '../../../playwright-report/results.json') }],
    ['list']
  ],
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  
  // Single project for API testing (no browser needed)
  projects: [
    {
      name: 'api',
      use: {
        baseURL: 'http://localhost:3000',
      },
    },
  ],
  
  // Backend server should already be running
  // User starts it manually before running tests
});
