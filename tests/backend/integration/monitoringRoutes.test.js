/**
 * Integration Tests for Monitoring Routes
 * Tests monitoring API endpoints
 */

const request = require('supertest');
const express = require('express');
const monitoringRoutes = require('../../../src/backend/src/routes/monitoringRoutes');
const monitoringService = require('../../../src/backend/src/services/monitoringService');
const { requestMonitoring } = require('../../../src/backend/src/middleware/monitoring');

describe('Monitoring Routes Integration Tests', () => {
  let app;

  beforeAll(() => {
    // Create Express app for testing
    app = express();
    app.use(express.json());
    
    // Add monitoring middleware to track requests
    app.use(requestMonitoring);
    
    app.use('/api/monitoring', monitoringRoutes);
    
    // Start monitoring service
    monitoringService.start();
  });

  afterAll(() => {
    // Stop monitoring service
    monitoringService.stop();
  });

  beforeEach(() => {
    // Reset metrics before each test
    monitoringService.reset();
  });

  describe('GET /api/monitoring/health', () => {
    it('should return 200 and system status', async () => {
      const response = await request(app)
        .get('/api/monitoring/health')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('status');
      expect(response.body.data).toHaveProperty('uptime');
      expect(response.body.data).toHaveProperty('timestamp');
      expect(response.body.data).toHaveProperty('services');
      expect(response.body.data).toHaveProperty('metrics');
    });

    it('should include all service statuses', async () => {
      const response = await request(app)
        .get('/api/monitoring/health')
        .expect(200);

      expect(response.body.data.services).toHaveProperty('database');
      expect(response.body.data.services).toHaveProperty('email');
      expect(response.body.data.services).toHaveProperty('rss');
      expect(response.body.data.services).toHaveProperty('cache');
    });

    it('should return valid status values', async () => {
      const response = await request(app)
        .get('/api/monitoring/health')
        .expect(200);

      const validStatuses = ['healthy', 'degraded', 'unhealthy'];
      expect(validStatuses).toContain(response.body.data.status);
    });
  });

  describe('GET /api/monitoring/health/detailed', () => {
    it('should return 200 and detailed health information', async () => {
      const response = await request(app)
        .get('/api/monitoring/health/detailed')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('overallStatus');
      expect(response.body.data).toHaveProperty('services');
      expect(response.body.data).toHaveProperty('uptime');
      expect(response.body.data).toHaveProperty('requests');
      expect(response.body.data).toHaveProperty('performance');
      expect(response.body.data).toHaveProperty('timestamp');
    });

    it('should include detailed service health checks', async () => {
      const response = await request(app)
        .get('/api/monitoring/health/detailed')
        .expect(200);

      const services = response.body.data.services;
      expect(services).toHaveProperty('database');
      expect(services).toHaveProperty('email');
      expect(services).toHaveProperty('rss');
      expect(services).toHaveProperty('cache');

      // Each service should have detailed info
      expect(services.database).toHaveProperty('status');
      expect(services.database).toHaveProperty('responseTime');
      expect(services.database).toHaveProperty('lastCheck');
    });

    it('should include performance metrics', async () => {
      const response = await request(app)
        .get('/api/monitoring/health/detailed')
        .expect(200);

      expect(response.body.data.performance).toHaveProperty('averageResponseTime');
      expect(response.body.data.requests).toHaveProperty('total');
      expect(response.body.data.requests).toHaveProperty('successful');
      expect(response.body.data.requests).toHaveProperty('failed');
    });
  });

  describe('GET /api/monitoring/metrics', () => {
    it('should return 200 and all metrics', async () => {
      const response = await request(app)
        .get('/api/monitoring/metrics')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('uptime');
      expect(response.body.data).toHaveProperty('requests');
      expect(response.body.data).toHaveProperty('performance');
      expect(response.body.data).toHaveProperty('downtime');
      expect(response.body.data).toHaveProperty('healthChecks');
      expect(response.body.data).toHaveProperty('monitoring');
    });

    it('should reflect recorded requests', async () => {
      // Record some requests
      monitoringService.recordRequest(150, true);
      monitoringService.recordRequest(200, true);
      monitoringService.recordRequest(300, false);

      const response = await request(app)
        .get('/api/monitoring/metrics')
        .expect(200);

      expect(response.body.data.requests.total).toBe(3);
      expect(response.body.data.requests.successful).toBe(2);
      expect(response.body.data.requests.failed).toBe(1);
    });

    it('should calculate correct averages', async () => {
      monitoringService.recordRequest(100, true);
      monitoringService.recordRequest(200, true);
      monitoringService.recordRequest(300, true);

      const response = await request(app)
        .get('/api/monitoring/metrics')
        .expect(200);

      expect(response.body.data.performance.averageResponseTime).toBe(200);
    });
  });

  describe('GET /api/monitoring/uptime', () => {
    it('should return 200 and uptime information', async () => {
      const response = await request(app)
        .get('/api/monitoring/uptime')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('uptime');
      expect(response.body.data).toHaveProperty('startTime');
      expect(response.body.data).toHaveProperty('isMonitoring');
    });

    it('should show monitoring is active', async () => {
      const response = await request(app)
        .get('/api/monitoring/uptime')
        .expect(200);

      expect(response.body.data.isMonitoring).toBe(true);
    });

    it('should have formatted uptime', async () => {
      const response = await request(app)
        .get('/api/monitoring/uptime')
        .expect(200);

      expect(response.body.data.uptime).toHaveProperty('formatted');
      expect(response.body.data.uptime).toHaveProperty('milliseconds');
      expect(response.body.data.uptime).toHaveProperty('seconds');
    });
  });

  describe('GET /api/monitoring/performance', () => {
    it('should return 200 and performance metrics', async () => {
      const response = await request(app)
        .get('/api/monitoring/performance')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('requests');
      expect(response.body.data).toHaveProperty('performance');
      expect(response.body.data).toHaveProperty('requestsPerMinute');
    });

    it('should calculate requests per minute', async () => {
      // Record some requests
      for (let i = 0; i < 10; i++) {
        monitoringService.recordRequest(100, true);
      }

      const response = await request(app)
        .get('/api/monitoring/performance')
        .expect(200);

      expect(response.body.data.requestsPerMinute).toBeGreaterThanOrEqual(0);
      expect(typeof response.body.data.requestsPerMinute).toBe('number');
    });

    it('should track slow requests', async () => {
      monitoringService.recordRequest(1500, true);
      monitoringService.recordRequest(500, true);

      const response = await request(app)
        .get('/api/monitoring/performance')
        .expect(200);

      expect(response.body.data.requests.slow).toBe(1);
    });
  });

  describe('POST /api/monitoring/downtime', () => {
    it('should return 200 and record downtime', async () => {
      const downtimeData = {
        startTime: new Date('2025-01-01T10:00:00Z'),
        endTime: new Date('2025-01-01T10:15:00Z'),
        reason: 'Scheduled maintenance'
      };

      const response = await request(app)
        .post('/api/monitoring/downtime')
        .send(downtimeData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('recorded');
      expect(response.body.data.incidents).toBe(1);
    });

    it('should return 400 if startTime is missing', async () => {
      const response = await request(app)
        .post('/api/monitoring/downtime')
        .send({ reason: 'Test' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('required');
    });

    it('should handle downtime without endTime (ongoing)', async () => {
      const downtimeData = {
        startTime: new Date().toISOString(),
        reason: 'Service interruption'
      };

      const response = await request(app)
        .post('/api/monitoring/downtime')
        .send(downtimeData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.incidents).toBe(1);
    });

    it('should use default reason if not provided', async () => {
      const downtimeData = {
        startTime: new Date().toISOString()
      };

      const response = await request(app)
        .post('/api/monitoring/downtime')
        .send(downtimeData)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('POST /api/monitoring/reset', () => {
    it('should return 200 and reset metrics in non-production', async () => {
      // Ensure not in production
      const oldEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      // Record some data
      monitoringService.recordRequest(100, true);
      monitoringService.recordRequest(200, false);

      const response = await request(app)
        .post('/api/monitoring/reset')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('reset');

      // Verify metrics were reset
      // Note: The POST request to /reset itself gets tracked by the middleware,
      // so total will be 1 (this request) instead of 0
      const metrics = monitoringService.getMetrics();
      expect(metrics.requests.total).toBe(1); // The reset request itself
      expect(metrics.requests.successful).toBe(1);

      // Restore environment
      process.env.NODE_ENV = oldEnv;
    });

    it('should return 403 in production environment', async () => {
      const oldEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const response = await request(app)
        .post('/api/monitoring/reset')
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('production');

      // Restore environment
      process.env.NODE_ENV = oldEnv;
    });
  });

  describe('Request metrics tracking through endpoints', () => {
    it('should track requests made to monitoring endpoints', async () => {
      // Get initial metrics
      const initialResponse = await request(app)
        .get('/api/monitoring/metrics');

      const initialTotal = initialResponse.body.data.requests.total;

      // Make several more requests
      await request(app).get('/api/monitoring/health');
      await request(app).get('/api/monitoring/uptime');
      await request(app).get('/api/monitoring/performance');

      // Get updated metrics
      const finalResponse = await request(app)
        .get('/api/monitoring/metrics');

      const finalTotal = finalResponse.body.data.requests.total;

      // Requests should have increased (at least by 3 new requests)
      expect(finalTotal).toBeGreaterThan(initialTotal);
    });
  });

  describe('Error handling', () => {
    it('should handle invalid route gracefully', async () => {
      await request(app)
        .get('/api/monitoring/nonexistent')
        .expect(404);
    });

    it('should handle malformed POST data', async () => {
      await request(app)
        .post('/api/monitoring/downtime')
        .send('invalid json')
        .expect(400);
    });
  });
});
