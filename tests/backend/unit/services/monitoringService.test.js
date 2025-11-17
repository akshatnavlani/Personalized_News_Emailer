/**
 * Unit Tests for Monitoring Service
 * Tests system health monitoring and metrics tracking
 */

// Mock dependencies
jest.mock('firebase-admin/firestore');
jest.mock('../../../../src/backend/src/services/emailService');
jest.mock('../../../../src/backend/src/services/rssService');
jest.mock('../../../../src/backend/src/services/articleCache');

describe('MonitoringService', () => {
  let monitoringService;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
    
    // Get fresh instance
    monitoringService = require('../../../../src/backend/src/services/monitoringService');
    monitoringService.reset();
  });

  afterEach(() => {
    if (monitoringService.isMonitoring) {
      monitoringService.stop();
    }
  });

  describe('start and stop', () => {
    it('should start monitoring service', () => {
      monitoringService.start();
      
      expect(monitoringService.isMonitoring).toBe(true);
      expect(monitoringService.healthCheckInterval).toBeDefined();
    });

    it('should not start if already running', () => {
      monitoringService.start();
      const firstInterval = monitoringService.healthCheckInterval;
      
      monitoringService.start();
      const secondInterval = monitoringService.healthCheckInterval;
      
      expect(firstInterval).toBe(secondInterval);
    });

    it('should stop monitoring service', () => {
      monitoringService.start();
      monitoringService.stop();
      
      expect(monitoringService.isMonitoring).toBe(false);
      expect(monitoringService.healthCheckInterval).toBeNull();
    });

    it('should handle stop when not running', () => {
      expect(() => monitoringService.stop()).not.toThrow();
      expect(monitoringService.isMonitoring).toBe(false);
    });
  });

  describe('recordRequest', () => {
    it('should record successful request', () => {
      monitoringService.recordRequest(150, true);
      
      const metrics = monitoringService.getMetrics();
      expect(metrics.requests.total).toBe(1);
      expect(metrics.requests.successful).toBe(1);
      expect(metrics.requests.failed).toBe(0);
    });

    it('should record failed request', () => {
      monitoringService.recordRequest(100, false);
      
      const metrics = monitoringService.getMetrics();
      expect(metrics.requests.total).toBe(1);
      expect(metrics.requests.successful).toBe(0);
      expect(metrics.requests.failed).toBe(1);
    });

    it('should record slow request (>1000ms)', () => {
      monitoringService.recordRequest(1500, true);
      
      const metrics = monitoringService.getMetrics();
      expect(metrics.requests.slow).toBe(1);
    });

    it('should calculate average response time', () => {
      monitoringService.recordRequest(100, true);
      monitoringService.recordRequest(200, true);
      monitoringService.recordRequest(300, true);
      
      const metrics = monitoringService.getMetrics();
      expect(metrics.performance.averageResponseTime).toBe(200);
    });

    it('should calculate success rate correctly', () => {
      monitoringService.recordRequest(100, true);
      monitoringService.recordRequest(100, true);
      monitoringService.recordRequest(100, false);
      
      const metrics = monitoringService.getMetrics();
      expect(metrics.requests.successRate).toBe(66.67);
      expect(metrics.requests.errorRate).toBe(33.33);
    });

    it('should handle zero requests gracefully', () => {
      const metrics = monitoringService.getMetrics();
      
      expect(metrics.performance.averageResponseTime).toBe(0);
      expect(metrics.requests.successRate).toBe(100);
      expect(metrics.requests.errorRate).toBe(0);
    });
  });

  describe('recordDowntime', () => {
    it('should record downtime incident', () => {
      const startTime = new Date('2025-01-01T10:00:00Z');
      const endTime = new Date('2025-01-01T10:15:00Z');
      
      monitoringService.recordDowntime({
        startTime,
        endTime,
        reason: 'Database maintenance'
      });
      
      const metrics = monitoringService.getMetrics();
      expect(metrics.downtime.incidents).toBe(1);
      expect(metrics.downtime.recentIncidents[0].reason).toBe('Database maintenance');
    });

    it('should calculate downtime duration', () => {
      const startTime = new Date('2025-01-01T10:00:00Z');
      const endTime = new Date('2025-01-01T10:15:00Z');
      
      monitoringService.recordDowntime({
        startTime,
        endTime,
        reason: 'Database maintenance'
      });
      
      const metrics = monitoringService.getMetrics();
      expect(metrics.downtime.totalDowntime).toBe(15 * 60 * 1000); // 15 minutes in ms
    });

    it('should handle ongoing downtime (no end time)', () => {
      const startTime = new Date(Date.now() - 5 * 60 * 1000); // 5 minutes ago
      
      monitoringService.recordDowntime({
        startTime,
        reason: 'Service interruption'
      });
      
      const metrics = monitoringService.getMetrics();
      expect(metrics.downtime.incidents).toBe(1);
      expect(metrics.downtime.totalDowntime).toBeGreaterThan(0);
    });

    it('should keep only recent incidents in summary', () => {
      // Record 7 incidents
      for (let i = 0; i < 7; i++) {
        monitoringService.recordDowntime({
          startTime: new Date(Date.now() - i * 60000),
          endTime: new Date(Date.now() - i * 60000 + 30000),
          reason: `Incident ${i}`
        });
      }
      
      const metrics = monitoringService.getMetrics();
      expect(metrics.downtime.incidents).toBe(7);
      expect(metrics.downtime.recentIncidents.length).toBe(5); // Only last 5
    });
  });

  describe('getUptime', () => {
    it('should return uptime in milliseconds', () => {
      const uptime = monitoringService.getUptime();
      
      expect(uptime).toBeGreaterThanOrEqual(0);
      expect(typeof uptime).toBe('number');
    });

    it('should increase over time', async () => {
      const uptime1 = monitoringService.getUptime();
      
      // Wait 100ms
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const uptime2 = monitoringService.getUptime();
      expect(uptime2).toBeGreaterThan(uptime1);
    });
  });

  describe('formatUptime', () => {
    it('should format uptime in days, hours, minutes, seconds', () => {
      const twoHours = 2 * 60 * 60 * 1000;
      const formatted = monitoringService.formatUptime(twoHours);
      
      // Only non-zero parts are shown for cleaner output
      expect(formatted).toBe('2h');
    });

    it('should handle only seconds', () => {
      const thirtySeconds = 30 * 1000;
      const formatted = monitoringService.formatUptime(thirtySeconds);
      
      expect(formatted).toBe('30s');
    });

    it('should handle days', () => {
      const threeDays = 3 * 24 * 60 * 60 * 1000;
      const formatted = monitoringService.formatUptime(threeDays);
      
      // Only non-zero parts are shown for cleaner output
      expect(formatted).toBe('3d');
    });

    it('should handle complex time periods', () => {
      const complexTime = (2 * 24 * 60 * 60 * 1000) + // 2 days
                         (5 * 60 * 60 * 1000) +        // 5 hours
                         (30 * 60 * 1000) +            // 30 minutes
                         (45 * 1000);                  // 45 seconds
      
      const formatted = monitoringService.formatUptime(complexTime);
      expect(formatted).toBe('2d 5h 30m 45s');
    });
  });

  describe('getMetrics', () => {
    it('should return comprehensive metrics object', () => {
      monitoringService.recordRequest(100, true);
      monitoringService.recordRequest(200, false);
      
      const metrics = monitoringService.getMetrics();
      
      expect(metrics).toHaveProperty('uptime');
      expect(metrics).toHaveProperty('requests');
      expect(metrics).toHaveProperty('performance');
      expect(metrics).toHaveProperty('downtime');
      expect(metrics).toHaveProperty('healthChecks');
      expect(metrics).toHaveProperty('monitoring');
    });

    it('should include formatted uptime', () => {
      const metrics = monitoringService.getMetrics();
      
      expect(metrics.uptime).toHaveProperty('formatted');
      expect(metrics.uptime).toHaveProperty('milliseconds');
      expect(metrics.uptime).toHaveProperty('seconds');
      expect(metrics.uptime).toHaveProperty('minutes');
      expect(metrics.uptime).toHaveProperty('hours');
      expect(metrics.uptime).toHaveProperty('days');
    });

    it('should include request statistics', () => {
      const metrics = monitoringService.getMetrics();
      
      expect(metrics.requests).toHaveProperty('total');
      expect(metrics.requests).toHaveProperty('successful');
      expect(metrics.requests).toHaveProperty('failed');
      expect(metrics.requests).toHaveProperty('slow');
      expect(metrics.requests).toHaveProperty('successRate');
      expect(metrics.requests).toHaveProperty('errorRate');
    });
  });

  describe('getSystemStatus', () => {
    it('should return overall system status', () => {
      const status = monitoringService.getSystemStatus();
      
      expect(status).toHaveProperty('status');
      expect(status).toHaveProperty('uptime');
      expect(status).toHaveProperty('timestamp');
      expect(status).toHaveProperty('services');
      expect(status).toHaveProperty('metrics');
    });

    it('should determine status as healthy when all services healthy', () => {
      monitoringService.metrics.healthChecks = {
        database: { status: 'healthy' },
        email: { status: 'healthy' },
        rss: { status: 'healthy' },
        cache: { status: 'healthy' }
      };
      
      const status = monitoringService.getSystemStatus();
      expect(status.status).toBe('healthy');
    });

    it('should determine status as degraded when some services degraded', () => {
      monitoringService.metrics.healthChecks = {
        database: { status: 'healthy' },
        email: { status: 'degraded' },
        rss: { status: 'healthy' },
        cache: { status: 'healthy' }
      };
      
      const status = monitoringService.getSystemStatus();
      expect(status.status).toBe('degraded');
    });

    it('should determine status as unhealthy when any service unhealthy', () => {
      monitoringService.metrics.healthChecks = {
        database: { status: 'healthy' },
        email: { status: 'healthy' },
        rss: { status: 'unhealthy' },
        cache: { status: 'healthy' }
      };
      
      const status = monitoringService.getSystemStatus();
      expect(status.status).toBe('unhealthy');
    });
  });

  describe('calculateRequestsPerMinute', () => {
    it('should calculate requests per minute', async () => {
      // Record some requests
      for (let i = 0; i < 10; i++) {
        monitoringService.recordRequest(100, true);
      }
      
      // Wait a bit for uptime
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const rpm = monitoringService.calculateRequestsPerMinute();
      expect(rpm).toBeGreaterThanOrEqual(0);
      expect(typeof rpm).toBe('number');
    });

    it('should handle zero uptime', () => {
      monitoringService.startTime = Date.now();
      monitoringService.recordRequest(100, true);
      
      const rpm = monitoringService.calculateRequestsPerMinute();
      expect(rpm).toBeGreaterThanOrEqual(0);
    });
  });

  describe('performHealthChecks', () => {
    it('should check all services', async () => {
      const results = await monitoringService.performHealthChecks();
      
      expect(results).toHaveProperty('database');
      expect(results).toHaveProperty('email');
      expect(results).toHaveProperty('rss');
      expect(results).toHaveProperty('cache');
    });

    it('should update metrics with health check results', async () => {
      await monitoringService.performHealthChecks();
      
      const metrics = monitoringService.getMetrics();
      expect(metrics.healthChecks.database).toHaveProperty('status');
      expect(metrics.healthChecks.database).toHaveProperty('lastCheck');
    });
  });

  describe('checkCacheHealth', () => {
    it('should return healthy status for working cache', async () => {
      // Mock ArticleCache class properly
      const ArticleCache = require('../../../../src/backend/src/services/articleCache');
      ArticleCache.mockImplementation(() => ({
        set: jest.fn(),
        get: jest.fn().mockReturnValue({ test: true }),
        delete: jest.fn(),
        getStats: jest.fn().mockReturnValue({ size: 10, maxSize: 1000 })
      }));
      
      const result = await monitoringService.checkCacheHealth();
      
      expect(result.status).toBe('healthy');
      expect(result).toHaveProperty('responseTime');
      expect(result).toHaveProperty('lastCheck');
      expect(result).toHaveProperty('message');
    });
  });

  describe('checkRSSHealth', () => {
    it('should return healthy status for RSS service', async () => {
      const result = await monitoringService.checkRSSHealth();
      
      expect(result.status).toBe('healthy');
      expect(result).toHaveProperty('responseTime');
      expect(result).toHaveProperty('lastCheck');
    });
  });

  describe('checkEmailHealth', () => {
    it('should return degraded when email not configured', async () => {
      delete process.env.EMAIL_USER;
      delete process.env.EMAIL_PASSWORD;
      
      const result = await monitoringService.checkEmailHealth();
      
      expect(result.status).toBe('degraded');
      expect(result.message).toContain('not configured');
    });

    it('should return healthy when email is configured', async () => {
      process.env.EMAIL_USER = 'test@example.com';
      process.env.EMAIL_PASSWORD = 'testpass';
      
      const result = await monitoringService.checkEmailHealth();
      
      expect(result.status).toBe('healthy');
      expect(result.message).toContain('configured');
    });
  });

  describe('checkDatabaseHealth', () => {
    it('should handle database check gracefully', async () => {
      const result = await monitoringService.checkDatabaseHealth();
      
      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('responseTime');
      expect(result).toHaveProperty('lastCheck');
      expect(['healthy', 'degraded', 'unhealthy']).toContain(result.status);
    });
  });

  describe('reset', () => {
    it('should reset all metrics', () => {
      monitoringService.recordRequest(100, true);
      monitoringService.recordRequest(200, false);
      monitoringService.recordDowntime({
        startTime: new Date(),
        reason: 'Test'
      });
      
      monitoringService.reset();
      
      const metrics = monitoringService.getMetrics();
      expect(metrics.requests.total).toBe(0);
      expect(metrics.requests.successful).toBe(0);
      expect(metrics.requests.failed).toBe(0);
      expect(metrics.downtime.incidents).toBe(0);
    });

    it('should reset start time', () => {
      const oldStartTime = monitoringService.startTime;
      
      // Wait a bit
      setTimeout(() => {}, 50);
      
      monitoringService.reset();
      
      const newStartTime = monitoringService.startTime;
      expect(newStartTime).toBeGreaterThanOrEqual(oldStartTime);
    });
  });
});
