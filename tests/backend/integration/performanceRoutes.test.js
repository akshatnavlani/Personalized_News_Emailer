/**
 * Integration Tests for Performance Routes
 * 
 * Tests the complete performance monitoring API endpoints:
 * - POST /api/performance/page-load
 * - POST /api/performance/api-call
 * - POST /api/performance/web-vitals
 * - POST /api/performance/lighthouse
 * - GET /api/performance/metrics
 * - GET /api/performance/report
 * - GET /api/performance/budgets
 * - PUT /api/performance/budgets
 * - DELETE /api/performance/metrics
 * 
 * SM-20 Checkpoint 1: Performance Testing Infrastructure
 */

const request = require('supertest');
const express = require('express');
const performanceRoutes = require('../../../src/backend/src/routes/performanceRoutes');
const performanceTestingService = require('../../../src/backend/src/services/performanceTestingService');

// Create test app
const app = express();
app.use(express.json());
app.use('/api/performance', performanceRoutes);

describe('Performance Routes - Integration Tests', () => {
  beforeEach(() => {
    // Clear metrics before each test
    performanceTestingService.clearMetrics();
  });

  describe('POST /api/performance/page-load', () => {
    test('should record page load metrics successfully', async () => {
      const metrics = {
        url: 'http://localhost:5173/',
        loadTime: 2500,
        domContentLoaded: 1200,
        firstPaint: 800,
        firstContentfulPaint: 900
      };

      const response = await request(app)
        .post('/api/performance/page-load')
        .send(metrics);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.record).toMatchObject({
        url: metrics.url,
        loadTime: metrics.loadTime
      });
      expect(response.body.budgetStatus).toBeDefined();
    });

    test('should return 400 for invalid metrics', async () => {
      const response = await request(app)
        .post('/api/performance/page-load')
        .send({ url: 'test' }); // Missing loadTime

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('url and loadTime are required');
    });

    test('should detect budget violations', async () => {
      const metrics = {
        url: 'http://localhost:5173/slow',
        loadTime: 5000 // Exceeds budget
      };

      const response = await request(app)
        .post('/api/performance/page-load')
        .send(metrics);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.budgetStatus.passed).toBe(false);
      expect(response.body.message).toContain('exceeded budget');
    });
  });

  describe('POST /api/performance/api-call', () => {
    test('should record API call metrics successfully', async () => {
      const metrics = {
        endpoint: '/api/news/latest',
        method: 'GET',
        responseTime: 150,
        statusCode: 200,
        payloadSize: 45000
      };

      const response = await request(app)
        .post('/api/performance/api-call')
        .send(metrics);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.record).toMatchObject({
        endpoint: metrics.endpoint,
        responseTime: metrics.responseTime
      });
    });

    test('should return 400 for invalid metrics', async () => {
      const response = await request(app)
        .post('/api/performance/api-call')
        .send({ endpoint: '/api/test' }); // Missing responseTime

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should track cached API calls', async () => {
      const metrics = {
        endpoint: '/api/news/cached',
        responseTime: 50,
        cached: true
      };

      const response = await request(app)
        .post('/api/performance/api-call')
        .send(metrics);

      expect(response.status).toBe(200);
      expect(response.body.record.cached).toBe(true);
    });
  });

  describe('POST /api/performance/web-vitals', () => {
    test('should record Web Vitals successfully', async () => {
      const vitals = {
        url: 'http://localhost:5173/',
        lcp: 2000,
        fid: 80,
        cls: 0.05,
        ttfb: 400
      };

      const response = await request(app)
        .post('/api/performance/web-vitals')
        .send(vitals);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.record).toMatchObject(vitals);
      expect(response.body.allPassed).toBe(true);
      expect(response.body.budgetValidation).toHaveProperty('lcp');
      expect(response.body.budgetValidation).toHaveProperty('fid');
      expect(response.body.budgetValidation).toHaveProperty('cls');
      expect(response.body.budgetValidation).toHaveProperty('ttfb');
    });

    test('should return 400 for invalid Web Vitals', async () => {
      const response = await request(app)
        .post('/api/performance/web-vitals')
        .send({}); // Missing url

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should detect failing Web Vitals', async () => {
      const vitals = {
        url: 'http://localhost:5173/slow',
        lcp: 3000, // Exceeds 2500ms budget
        fid: 150,  // Exceeds 100ms budget
        cls: 0.15, // Exceeds 0.1 budget
        ttfb: 800  // Exceeds 600ms budget
      };

      const response = await request(app)
        .post('/api/performance/web-vitals')
        .send(vitals);

      expect(response.status).toBe(200);
      expect(response.body.allPassed).toBe(false);
      expect(response.body.budgetValidation.lcp.passed).toBe(false);
      expect(response.body.budgetValidation.fid.passed).toBe(false);
      expect(response.body.budgetValidation.cls.passed).toBe(false);
      expect(response.body.budgetValidation.ttfb.passed).toBe(false);
    });
  });

  describe('POST /api/performance/lighthouse', () => {
    test('should record Lighthouse score successfully', async () => {
      const score = {
        url: 'http://localhost:5173/',
        performance: 95,
        accessibility: 98,
        bestPractices: 92,
        seo: 100
      };

      const response = await request(app)
        .post('/api/performance/lighthouse')
        .send(score);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.record).toMatchObject(score);
      expect(response.body.budgetStatus.passed).toBe(true);
    });

    test('should return 400 for invalid Lighthouse score', async () => {
      const response = await request(app)
        .post('/api/performance/lighthouse')
        .send({ url: 'test' }); // Missing performance score

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should detect low Lighthouse score', async () => {
      const score = {
        url: 'http://localhost:5173/slow',
        performance: 75 // Below 90 budget
      };

      const response = await request(app)
        .post('/api/performance/lighthouse')
        .send(score);

      expect(response.status).toBe(200);
      expect(response.body.budgetStatus.passed).toBe(false);
      expect(response.body.message).toContain('below budget');
    });
  });

  describe('GET /api/performance/metrics', () => {
    beforeEach(async () => {
      // Add sample data
      await request(app)
        .post('/api/performance/page-load')
        .send({ url: 'http://localhost:5173/', loadTime: 2500 });

      await request(app)
        .post('/api/performance/api-call')
        .send({ endpoint: '/api/news/latest', responseTime: 150 });

      await request(app)
        .post('/api/performance/web-vitals')
        .send({ url: 'http://localhost:5173/', lcp: 2000, fid: 80, cls: 0.05, ttfb: 400 });
    });

    test('should retrieve all metrics', async () => {
      const response = await request(app)
        .get('/api/performance/metrics');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.summary).toHaveProperty('pageLoads');
      expect(response.body.summary).toHaveProperty('apiCalls');
      expect(response.body.summary).toHaveProperty('webVitals');
      expect(response.body.summary).toHaveProperty('lighthouseScores');
    });

    test('should filter metrics by type', async () => {
      const response = await request(app)
        .get('/api/performance/metrics')
        .query({ type: 'pageLoads' });

      expect(response.status).toBe(200);
      expect(response.body.summary).toHaveProperty('pageLoads');
      expect(response.body.summary).not.toHaveProperty('apiCalls');
    });

    test('should filter metrics by URL', async () => {
      await request(app)
        .post('/api/performance/page-load')
        .send({ url: 'http://localhost:5173/page2', loadTime: 3000 });

      const response = await request(app)
        .get('/api/performance/metrics')
        .query({ type: 'pageLoads', url: 'http://localhost:5173/' });

      expect(response.status).toBe(200);
      expect(response.body.summary.pageLoads.count).toBe(1);
    });

    test('should limit number of records', async () => {
      // Add more records
      for (let i = 0; i < 5; i++) {
        await request(app)
          .post('/api/performance/page-load')
          .send({ url: `http://localhost:5173/page${i}`, loadTime: 2000 + i * 100 });
      }

      const response = await request(app)
        .get('/api/performance/metrics')
        .query({ type: 'pageLoads', limit: 3 });

      expect(response.status).toBe(200);
      expect(response.body.summary.pageLoads.count).toBe(3);
    });
  });

  describe('GET /api/performance/report', () => {
    beforeEach(async () => {
      // Add various metrics
      await request(app)
        .post('/api/performance/page-load')
        .send({ url: 'http://localhost:5173/', loadTime: 2500 });

      await request(app)
        .post('/api/performance/page-load')
        .send({ url: 'http://localhost:5173/', loadTime: 3500 });

      await request(app)
        .post('/api/performance/api-call')
        .send({ endpoint: '/api/news/latest', responseTime: 150 });

      await request(app)
        .post('/api/performance/api-call')
        .send({ endpoint: '/api/news/slow', responseTime: 300 });
    });

    test('should generate performance report', async () => {
      const response = await request(app)
        .get('/api/performance/report');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.report).toHaveProperty('timeRange');
      expect(response.body.report).toHaveProperty('budgets');
      expect(response.body.report).toHaveProperty('metrics');
      expect(response.body.report).toHaveProperty('healthScore');
    });

    test('should calculate budget compliance', async () => {
      const response = await request(app)
        .get('/api/performance/report');

      expect(response.body.report.metrics.pageLoads).toHaveProperty('budgetCompliance');
      expect(response.body.report.metrics.apiCalls).toHaveProperty('budgetCompliance');
    });

    test('should respect time range parameter', async () => {
      // Add a small delay to ensure previous records are outside the time range
      await new Promise(resolve => setTimeout(resolve, 150));
      
      const response = await request(app)
        .get('/api/performance/report')
        .query({ timeRange: 100 }); // Only 100ms

      expect(response.status).toBe(200);
      expect(response.body.report.metrics.pageLoads.count).toBe(0);
    });
  });

  describe('GET /api/performance/budgets', () => {
    test('should retrieve current budgets', async () => {
      const response = await request(app)
        .get('/api/performance/budgets');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.budgets).toHaveProperty('pageLoadTime');
      expect(response.body.budgets).toHaveProperty('apiResponseTime');
      expect(response.body.budgets).toHaveProperty('lighthouseScore');
      expect(response.body.budgets).toHaveProperty('lcp');
      expect(response.body.budgets).toHaveProperty('fid');
      expect(response.body.budgets).toHaveProperty('cls');
      expect(response.body.budgets).toHaveProperty('ttfb');
    });
  });

  describe('PUT /api/performance/budgets', () => {
    test('should update performance budgets', async () => {
      const newBudgets = {
        pageLoadTime: 2500,
        apiResponseTime: 150
      };

      const response = await request(app)
        .put('/api/performance/budgets')
        .send(newBudgets);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.budgets.pageLoadTime).toBe(2500);
      expect(response.body.budgets.apiResponseTime).toBe(150);
    });

    test('should return 400 for invalid budgets', async () => {
      const response = await request(app)
        .put('/api/performance/budgets')
        .send({ invalidKey: 1000 });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invalid budget keys');
    });

    test('should return 400 for non-object budgets', async () => {
      const response = await request(app)
        .put('/api/performance/budgets')
        .send(null);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('DELETE /api/performance/metrics', () => {
    beforeEach(async () => {
      // Add sample data
      await request(app)
        .post('/api/performance/page-load')
        .send({ url: 'http://localhost:5173/', loadTime: 2500 });

      await request(app)
        .post('/api/performance/api-call')
        .send({ endpoint: '/api/news/latest', responseTime: 150 });
    });

    test('should clear specific metric type', async () => {
      const response = await request(app)
        .delete('/api/performance/metrics')
        .query({ type: 'pageLoads' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('pageLoads');

      // Verify pageLoads cleared but apiCalls remain
      const metricsResponse = await request(app)
        .get('/api/performance/metrics');

      expect(metricsResponse.body.summary.pageLoads.count).toBe(0);
      expect(metricsResponse.body.summary.apiCalls.count).toBe(1);
    });

    test('should clear all metrics when no type specified', async () => {
      const response = await request(app)
        .delete('/api/performance/metrics');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('all');

      // Verify all metrics cleared
      const metricsResponse = await request(app)
        .get('/api/performance/metrics');

      expect(metricsResponse.body.summary.pageLoads.count).toBe(0);
      expect(metricsResponse.body.summary.apiCalls.count).toBe(0);
    });

    test('should return 400 for invalid metric type', async () => {
      const response = await request(app)
        .delete('/api/performance/metrics')
        .query({ type: 'invalid' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('End-to-End Performance Tracking', () => {
    test('should track complete user journey', async () => {
      // 1. Record page load
      await request(app)
        .post('/api/performance/page-load')
        .send({
          url: 'http://localhost:5173/',
          loadTime: 2500,
          domContentLoaded: 1200,
          firstPaint: 800,
          firstContentfulPaint: 900
        });

      // 2. Record multiple API calls
      await request(app)
        .post('/api/performance/api-call')
        .send({ endpoint: '/api/news/latest', responseTime: 150, cached: false });

      await request(app)
        .post('/api/performance/api-call')
        .send({ endpoint: '/api/news/latest', responseTime: 50, cached: true });

      // 3. Record Web Vitals
      await request(app)
        .post('/api/performance/web-vitals')
        .send({
          url: 'http://localhost:5173/',
          lcp: 2000,
          fid: 80,
          cls: 0.05,
          ttfb: 400
        });

      // 4. Record Lighthouse score
      await request(app)
        .post('/api/performance/lighthouse')
        .send({
          url: 'http://localhost:5173/',
          performance: 95,
          accessibility: 98,
          bestPractices: 92,
          seo: 100
        });

      // 5. Get comprehensive report
      const reportResponse = await request(app)
        .get('/api/performance/report');

      expect(reportResponse.status).toBe(200);
      expect(reportResponse.body.report.metrics.pageLoads.count).toBe(1);
      expect(reportResponse.body.report.metrics.apiCalls.count).toBe(2);
      expect(reportResponse.body.report.metrics.webVitals.count).toBe(1);
      expect(reportResponse.body.report.metrics.lighthouseScores.count).toBe(1);
      
      // Verify cache hit rate
      expect(reportResponse.body.report.metrics.apiCalls.statistics.cacheHitRate).toBe(50);
      
      // Verify health score
      expect(reportResponse.body.report.healthScore).toBeGreaterThan(80);
    });
  });
});
