/**
 * Unit Tests for PerformanceTestingService
 * 
 * Tests all performance measurement and monitoring functionality:
 * - Page load metrics recording
 * - API call performance tracking
 * - Web Vitals recording
 * - Lighthouse score tracking
 * - Statistics calculation
 * - Budget validation
 * - Report generation
 * 
 * SM-20 Checkpoint 1: Performance Testing Infrastructure
 */

const performanceTestingService = require('../../../../src/backend/src/services/performanceTestingService');

describe('PerformanceTestingService - Unit Tests', () => {
  beforeEach(() => {
    // Clear metrics before each test
    performanceTestingService.clearMetrics();
    
    // Reset budgets to defaults
    performanceTestingService.updateBudgets({
      pageLoadTime: 3000,
      apiResponseTime: 200,
      bundleSize: 307200,
      lighthouseScore: 90,
      lcp: 2500,
      fid: 100,
      cls: 0.1,
      ttfb: 600
    });
  });

  describe('recordPageLoad', () => {
    test('should record valid page load metrics', () => {
      const metrics = {
        url: 'http://localhost:5173/',
        loadTime: 2500,
        domContentLoaded: 1200,
        firstPaint: 800,
        firstContentfulPaint: 900,
        userAgent: 'Mozilla/5.0',
        connection: '4g'
      };

      const result = performanceTestingService.recordPageLoad(metrics);

      expect(result.success).toBe(true);
      expect(result.record).toMatchObject({
        url: metrics.url,
        loadTime: metrics.loadTime,
        domContentLoaded: metrics.domContentLoaded
      });
      expect(result.budgetStatus.passed).toBe(true);
      expect(result.budgetStatus.exceededBy).toBe(0);
    });

    test('should validate against page load budget', () => {
      const metrics = {
        url: 'http://localhost:5173/slow-page',
        loadTime: 4000 // Exceeds 3000ms budget
      };

      const result = performanceTestingService.recordPageLoad(metrics);

      expect(result.success).toBe(true);
      expect(result.budgetStatus.passed).toBe(false);
      expect(result.budgetStatus.exceededBy).toBe(1000);
      expect(result.message).toContain('exceeded budget');
    });

    test('should throw error for invalid metrics', () => {
      expect(() => {
        performanceTestingService.recordPageLoad({});
      }).toThrow('Invalid page load metrics');

      expect(() => {
        performanceTestingService.recordPageLoad({ url: 'test' });
      }).toThrow('Invalid page load metrics');
    });

    test('should trim history when exceeding max size', () => {
      // Set a small max size for testing
      performanceTestingService.maxHistorySize = 10;

      // Add 15 records
      for (let i = 0; i < 15; i++) {
        performanceTestingService.recordPageLoad({
          url: `http://localhost:5173/page${i}`,
          loadTime: 2000 + i
        });
      }

      const metrics = performanceTestingService.getMetrics({ type: 'pageLoads' });
      expect(metrics.summary.pageLoads.count).toBe(10);
    });
  });

  describe('recordApiCall', () => {
    test('should record valid API call metrics', () => {
      const metrics = {
        endpoint: '/api/news/latest',
        method: 'GET',
        responseTime: 150,
        statusCode: 200,
        payloadSize: 45000,
        cached: false
      };

      const result = performanceTestingService.recordApiCall(metrics);

      expect(result.success).toBe(true);
      expect(result.record).toMatchObject(metrics);
      expect(result.budgetStatus.passed).toBe(true);
    });

    test('should validate against API response time budget', () => {
      const metrics = {
        endpoint: '/api/news/fetch-all',
        responseTime: 350 // Exceeds 200ms budget
      };

      const result = performanceTestingService.recordApiCall(metrics);

      expect(result.success).toBe(true);
      expect(result.budgetStatus.passed).toBe(false);
      expect(result.budgetStatus.exceededBy).toBe(150);
    });

    test('should throw error for invalid API metrics', () => {
      expect(() => {
        performanceTestingService.recordApiCall({});
      }).toThrow('Invalid API metrics');

      expect(() => {
        performanceTestingService.recordApiCall({ endpoint: '/api/test' });
      }).toThrow('Invalid API metrics');
    });

    test('should record cached API calls', () => {
      performanceTestingService.recordApiCall({
        endpoint: '/api/news/cached',
        responseTime: 50,
        cached: true
      });

      performanceTestingService.recordApiCall({
        endpoint: '/api/news/not-cached',
        responseTime: 150,
        cached: false
      });

      const metrics = performanceTestingService.getMetrics({ type: 'apiCalls' });
      expect(metrics.summary.apiCalls.statistics.cacheHitRate).toBe(50);
    });
  });

  describe('recordWebVitals', () => {
    test('should record all Web Vitals metrics', () => {
      const vitals = {
        url: 'http://localhost:5173/',
        lcp: 2000,
        fid: 80,
        cls: 0.05,
        ttfb: 400
      };

      const result = performanceTestingService.recordWebVitals(vitals);

      expect(result.success).toBe(true);
      expect(result.record).toMatchObject(vitals);
      expect(result.allPassed).toBe(true);
      expect(result.budgetValidation.lcp.passed).toBe(true);
      expect(result.budgetValidation.fid.passed).toBe(true);
      expect(result.budgetValidation.cls.passed).toBe(true);
      expect(result.budgetValidation.ttfb.passed).toBe(true);
    });

    test('should detect when Web Vitals exceed budgets', () => {
      const vitals = {
        url: 'http://localhost:5173/slow',
        lcp: 3000, // Exceeds 2500ms
        fid: 150,  // Exceeds 100ms
        cls: 0.15, // Exceeds 0.1
        ttfb: 800  // Exceeds 600ms
      };

      const result = performanceTestingService.recordWebVitals(vitals);

      expect(result.success).toBe(true);
      expect(result.allPassed).toBe(false);
      expect(result.budgetValidation.lcp.passed).toBe(false);
      expect(result.budgetValidation.fid.passed).toBe(false);
      expect(result.budgetValidation.cls.passed).toBe(false);
      expect(result.budgetValidation.ttfb.passed).toBe(false);
    });

    test('should handle partial Web Vitals data', () => {
      const vitals = {
        url: 'http://localhost:5173/',
        lcp: 2000,
        fid: null,
        cls: null,
        ttfb: 500
      };

      const result = performanceTestingService.recordWebVitals(vitals);

      expect(result.success).toBe(true);
      expect(result.budgetValidation.lcp.passed).toBe(true);
      expect(result.budgetValidation.fid.passed).toBe(null);
      expect(result.budgetValidation.cls.passed).toBe(null);
      expect(result.budgetValidation.ttfb.passed).toBe(true);
    });

    test('should throw error for invalid Web Vitals', () => {
      expect(() => {
        performanceTestingService.recordWebVitals({});
      }).toThrow('Invalid Web Vitals');
    });
  });

  describe('recordLighthouseScore', () => {
    test('should record Lighthouse scores', () => {
      const score = {
        url: 'http://localhost:5173/',
        performance: 95,
        accessibility: 98,
        bestPractices: 92,
        seo: 100,
        metrics: {
          fcp: 1200,
          lcp: 2000,
          tti: 3500
        }
      };

      const result = performanceTestingService.recordLighthouseScore(score);

      expect(result.success).toBe(true);
      expect(result.record).toMatchObject(score);
      expect(result.budgetStatus.passed).toBe(true);
    });

    test('should detect low Lighthouse scores', () => {
      const score = {
        url: 'http://localhost:5173/slow',
        performance: 75 // Below 90 budget
      };

      const result = performanceTestingService.recordLighthouseScore(score);

      expect(result.success).toBe(true);
      expect(result.budgetStatus.passed).toBe(false);
      expect(result.budgetStatus.exceededBy).toBe(15);
      expect(result.message).toContain('below budget');
    });

    test('should throw error for invalid Lighthouse score', () => {
      expect(() => {
        performanceTestingService.recordLighthouseScore({});
      }).toThrow('Invalid Lighthouse score');

      expect(() => {
        performanceTestingService.recordLighthouseScore({ url: 'test' });
      }).toThrow('Invalid Lighthouse score');
    });
  });

  describe('getMetrics', () => {
    beforeEach(() => {
      // Add sample data
      performanceTestingService.recordPageLoad({
        url: 'http://localhost:5173/',
        loadTime: 2500
      });

      performanceTestingService.recordApiCall({
        endpoint: '/api/news/latest',
        responseTime: 150
      });

      performanceTestingService.recordWebVitals({
        url: 'http://localhost:5173/',
        lcp: 2000,
        fid: 80,
        cls: 0.05,
        ttfb: 400
      });
    });

    test('should retrieve all metrics', () => {
      const result = performanceTestingService.getMetrics();

      expect(result.success).toBe(true);
      expect(result.summary).toHaveProperty('pageLoads');
      expect(result.summary).toHaveProperty('apiCalls');
      expect(result.summary).toHaveProperty('webVitals');
      expect(result.summary).toHaveProperty('lighthouseScores');
    });

    test('should filter metrics by type', () => {
      const result = performanceTestingService.getMetrics({ type: 'pageLoads' });

      expect(result.success).toBe(true);
      expect(result.summary).toHaveProperty('pageLoads');
      expect(result.summary).not.toHaveProperty('apiCalls');
      expect(result.summary.pageLoads.count).toBe(1);
    });

    test('should filter metrics by URL', () => {
      performanceTestingService.recordPageLoad({
        url: 'http://localhost:5173/page2',
        loadTime: 3000
      });

      const result = performanceTestingService.getMetrics({
        type: 'pageLoads',
        url: 'http://localhost:5173/'
      });

      expect(result.success).toBe(true);
      expect(result.summary.pageLoads.count).toBe(1);
      expect(result.summary.pageLoads.records[0].url).toBe('http://localhost:5173/');
    });

    test('should limit number of records', () => {
      // Add more records
      for (let i = 0; i < 10; i++) {
        performanceTestingService.recordPageLoad({
          url: `http://localhost:5173/page${i}`,
          loadTime: 2000 + i * 100
        });
      }

      const result = performanceTestingService.getMetrics({
        type: 'pageLoads',
        limit: 5
      });

      expect(result.summary.pageLoads.count).toBe(5);
    });

    test('should calculate statistics', () => {
      const result = performanceTestingService.getMetrics({ type: 'pageLoads' });

      expect(result.summary.pageLoads.statistics).toHaveProperty('loadTime');
      expect(result.summary.pageLoads.statistics.loadTime).toHaveProperty('avg');
      expect(result.summary.pageLoads.statistics.loadTime).toHaveProperty('min');
      expect(result.summary.pageLoads.statistics.loadTime).toHaveProperty('max');
    });

    test('should throw error for invalid metric type', () => {
      expect(() => {
        performanceTestingService.getMetrics({ type: 'invalid' });
      }).toThrow('Invalid metric type');
    });
  });

  describe('getPerformanceReport', () => {
    beforeEach(() => {
      // Add various metrics
      performanceTestingService.recordPageLoad({
        url: 'http://localhost:5173/',
        loadTime: 2500
      });

      performanceTestingService.recordPageLoad({
        url: 'http://localhost:5173/',
        loadTime: 3500 // Exceeds budget
      });

      performanceTestingService.recordApiCall({
        endpoint: '/api/news/latest',
        responseTime: 150
      });

      performanceTestingService.recordApiCall({
        endpoint: '/api/news/slow',
        responseTime: 300 // Exceeds budget
      });
    });

    test('should generate performance report', () => {
      const result = performanceTestingService.getPerformanceReport();

      expect(result.success).toBe(true);
      expect(result.report).toHaveProperty('timeRange');
      expect(result.report).toHaveProperty('generatedAt');
      expect(result.report).toHaveProperty('budgets');
      expect(result.report).toHaveProperty('metrics');
      expect(result.report).toHaveProperty('healthScore');
    });

    test('should calculate budget compliance', () => {
      const result = performanceTestingService.getPerformanceReport();

      expect(result.report.metrics.pageLoads).toHaveProperty('budgetCompliance');
      expect(result.report.metrics.apiCalls).toHaveProperty('budgetCompliance');
      
      // 50% of page loads are within budget
      expect(result.report.metrics.pageLoads.budgetCompliance).toBe(50);
      
      // 50% of API calls are within budget
      expect(result.report.metrics.apiCalls.budgetCompliance).toBe(50);
    });

    test('should calculate health score', () => {
      const result = performanceTestingService.getPerformanceReport();

      expect(result.report.healthScore).toBeGreaterThan(0);
      expect(result.report.healthScore).toBeLessThanOrEqual(100);
    });

    test('should respect time range filter', async () => {
      // Add a small delay to ensure previous records are outside the time range
      await new Promise(resolve => setTimeout(resolve, 150));
      
      const result = performanceTestingService.getPerformanceReport({
        timeRange: 100 // Only 100ms - should exclude all metrics
      });

      expect(result.report.metrics.pageLoads.count).toBe(0);
      expect(result.report.metrics.apiCalls.count).toBe(0);
    });
  });

  describe('clearMetrics', () => {
    beforeEach(() => {
      // Add sample data
      performanceTestingService.recordPageLoad({
        url: 'http://localhost:5173/',
        loadTime: 2500
      });

      performanceTestingService.recordApiCall({
        endpoint: '/api/news/latest',
        responseTime: 150
      });
    });

    test('should clear specific metric type', () => {
      const result = performanceTestingService.clearMetrics('pageLoads');

      expect(result.success).toBe(true);
      expect(result.message).toContain('pageLoads');

      const metrics = performanceTestingService.getMetrics();
      expect(metrics.summary.pageLoads.count).toBe(0);
      expect(metrics.summary.apiCalls.count).toBe(1);
    });

    test('should clear all metrics', () => {
      const result = performanceTestingService.clearMetrics();

      expect(result.success).toBe(true);
      expect(result.message).toContain('all');

      const metrics = performanceTestingService.getMetrics();
      expect(metrics.summary.pageLoads.count).toBe(0);
      expect(metrics.summary.apiCalls.count).toBe(0);
      expect(metrics.summary.webVitals.count).toBe(0);
    });

    test('should throw error for invalid metric type', () => {
      expect(() => {
        performanceTestingService.clearMetrics('invalid');
      }).toThrow('Invalid metric type');
    });
  });

  describe('updateBudgets', () => {
    test('should update performance budgets', () => {
      const newBudgets = {
        pageLoadTime: 2500,
        apiResponseTime: 150
      };

      const result = performanceTestingService.updateBudgets(newBudgets);

      expect(result.success).toBe(true);
      expect(result.budgets.pageLoadTime).toBe(2500);
      expect(result.budgets.apiResponseTime).toBe(150);
    });

    test('should throw error for invalid budgets', () => {
      expect(() => {
        performanceTestingService.updateBudgets(null);
      }).toThrow('Invalid budgets');

      expect(() => {
        performanceTestingService.updateBudgets({ invalidKey: 1000 });
      }).toThrow('Invalid budget keys');
    });
  });

  describe('Statistics Calculations', () => {
    beforeEach(() => {
      // Add multiple records for statistics
      for (let i = 0; i < 10; i++) {
        performanceTestingService.recordPageLoad({
          url: 'http://localhost:5173/',
          loadTime: 2000 + i * 100
        });
      }
    });

    test('should calculate min, max, avg correctly', () => {
      const result = performanceTestingService.getMetrics({ type: 'pageLoads' });
      const stats = result.summary.pageLoads.statistics.loadTime;

      expect(stats.min).toBe(2000);
      expect(stats.max).toBe(2900);
      expect(stats.avg).toBe(2450);
    });

    test('should calculate percentiles correctly', () => {
      const result = performanceTestingService.getMetrics({ type: 'pageLoads' });
      const stats = result.summary.pageLoads.statistics.loadTime;

      expect(stats.p50).toBeDefined();
      expect(stats.p95).toBeDefined();
      expect(stats.p50).toBeLessThanOrEqual(stats.p95);
    });
  });
});
