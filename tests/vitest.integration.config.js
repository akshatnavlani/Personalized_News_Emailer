import { defineConfig } from 'vitest/config';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const frontendSrc = path.resolve(projectRoot, 'src/frontend/src');

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./frontend/setup.js'],
    include: ['**/frontend/integration/**/*.test.js'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      reportsDirectory: path.resolve(projectRoot, 'coverage/frontend-integration'),
      // ONLY track these two specific service files that are tested
      include: [
        `${frontendSrc}/services/newsService.js`.replace(/\\/g, '/'),
        `${frontendSrc}/services/preferencesService.js`.replace(/\\/g, '/')
      ],
      // Exclude everything else
      exclude: [
        '**/node_modules/**',
        '**/*.test.js',
        '**/*.spec.js'
      ],
      // Set thresholds for these services only
      thresholds: {
        statements: 75,
        branches: 75,
        functions: 75,
        lines: 75,
      },
      all: false, // Don't include all files, only what's imported
      allowExternal: true,
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '../src/frontend/src'),
    },
  },
});
