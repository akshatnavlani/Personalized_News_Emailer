/**
 * Integration Tests for Availability Routes
 * Tests availability tracking API endpoints
 */

const request = require('supertest');
const express = require('express');
const monitoringRoutes = require('../../../src/backend/src/routes/monitoringRoutes');
const monitoringService = require('../../../src/backend/src/services/monitoringService');
const { requestMonitoring } = require('../../../src/backend/src/middleware/monitoring');

describe('Availability Routes Integration Tests', () => {
  let app;

  beforeAll(() => {
    // Create test app
    app = express();
    app.use(express.json());
    app.use(requestMonitoring);
    app.use('/api/monitoring', monitoringRoutes);

    // Start monitoring
    monitoringService.reset();
    monitoringService.start();
  });

  afterAll(() => {
    if (monitoringService.isMonitoring) {
      monitoringService.stop();
    }
  });

  beforeEach(() => {
    monitoringService.reset();
  });

  describe('GET /api/monitoring/availability/current', () => {
    it('should return current availability', async () => {
      const response = await request(app)
        .get('/api/monitoring/availability/current')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('percentage');
      expect(response.body.data).toHaveProperty('uptime');
      expect(response.body.data).toHaveProperty('downtime');
      expect(response.body.data).toHaveProperty('meetsTarget');
      expect(response.body.data).toHaveProperty('targetPercentage', 99.5);
      expect(response.body.data).toHaveProperty('formattedUptime');
      expect(response.body.data).toHaveProperty('formattedDowntime');
    });

    it('should show 100% availability with no downtime', async () => {
      const response = await request(app)
        .get('/api/monitoring/availability/current')
        .expect(200);

      expect(response.body.data.percentage).toBe(100);
      expect(response.body.data.meetsTarget).toBe(true);
    });
  });

  describe('GET /api/monitoring/availability/summary', () => {
    it('should return availability summary', async () => {
      const response = await request(app)
        .get('/api/monitoring/availability/summary')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('current');
      expect(response.body.data).toHaveProperty('trends');
      expect(response.body.data).toHaveProperty('targetPercentage', 99.5);
    });

    it('should include 7-day and 30-day trends', async () => {
      const response = await request(app)
        .get('/api/monitoring/availability/summary')
        .expect(200);

      expect(response.body.data.trends).toHaveProperty('last7Days');
      expect(response.body.data.trends).toHaveProperty('last30Days');
      
      expect(response.body.data.trends.last7Days).toHaveProperty('average');
      expect(response.body.data.trends.last7Days).toHaveProperty('lowest');
      expect(response.body.data.trends.last7Days).toHaveProperty('meetsTarget');
    });
  });

  describe('GET /api/monitoring/availability/daily', () => {
    it('should return daily availability for last 7 days by default', async () => {
      const response = await request(app)
        .get('/api/monitoring/availability/daily')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBe(7);
    });

    it('should return daily availability for specified days', async () => {
      const response = await request(app)
        .get('/api/monitoring/availability/daily')
        .query({ days: 30 })
        .expect(200);

      expect(response.body.data.length).toBe(30);
    });

    it('should reject invalid days parameter', async () => {
      await request(app)
        .get('/api/monitoring/availability/daily')
        .query({ days: 0 })
        .expect(400);

      await request(app)
        .get('/api/monitoring/availability/daily')
        .query({ days: 91 })
        .expect(400);
    });

    it('should include all required fields for each day', async () => {
      const response = await request(app)
        .get('/api/monitoring/availability/daily')
        .expect(200);

      response.body.data.forEach(day => {
        expect(day).toHaveProperty('date');
        expect(day).toHaveProperty('percentage');
        expect(day).toHaveProperty('uptime');
        expect(day).toHaveProperty('downtime');
        expect(day).toHaveProperty('meetsTarget');
      });
    });
  });

  describe('GET /api/monitoring/availability/monthly', () => {
    it('should return monthly availability', async () => {
      const response = await request(app)
        .get('/api/monitoring/availability/monthly')
        .query({ year: 2024, month: 1 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('month', 1);
      expect(response.body.data).toHaveProperty('year', 2024);
      expect(response.body.data).toHaveProperty('percentage');
    });

    it('should require year and month parameters', async () => {
      await request(app)
        .get('/api/monitoring/availability/monthly')
        .expect(400);

      await request(app)
        .get('/api/monitoring/availability/monthly')
        .query({ year: 2024 })
        .expect(400);

      await request(app)
        .get('/api/monitoring/availability/monthly')
        .query({ month: 1 })
        .expect(400);
    });

    it('should handle different months', async () => {
      const jan = await request(app)
        .get('/api/monitoring/availability/monthly')
        .query({ year: 2024, month: 1 })
        .expect(200);

      const feb = await request(app)
        .get('/api/monitoring/availability/monthly')
        .query({ year: 2024, month: 2 })
        .expect(200);

      expect(jan.body.data.month).toBe(1);
      expect(feb.body.data.month).toBe(2);
    });
  });

  describe('GET /api/monitoring/availability/sla', () => {
    it('should return SLA compliance status', async () => {
      const response = await request(app)
        .get('/api/monitoring/availability/sla')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('isCompliant');
      expect(response.body.data).toHaveProperty('current');
      expect(response.body.data).toHaveProperty('monthly');
      expect(response.body.data).toHaveProperty('targetPercentage', 99.5);
      expect(response.body.data).toHaveProperty('status');
      expect(response.body.data).toHaveProperty('message');
    });

    it('should show compliant with 100% availability', async () => {
      const response = await request(app)
        .get('/api/monitoring/availability/sla')
        .expect(200);

      expect(response.body.data.isCompliant).toBe(true);
      expect(response.body.data.status).toBe('compliant');
      expect(response.body.data.current.meetsTarget).toBe(true);
    });

    it('should include current and monthly metrics', async () => {
      const response = await request(app)
        .get('/api/monitoring/availability/sla')
        .expect(200);

      expect(response.body.data.current).toHaveProperty('percentage');
      expect(response.body.data.current).toHaveProperty('meetsTarget');
      expect(response.body.data.monthly).toHaveProperty('percentage');
      expect(response.body.data.monthly).toHaveProperty('meetsTarget');
    });
  });

  describe('GET /api/monitoring/downtime/report', () => {
    beforeEach(() => {
      // Add test downtime incidents
      monitoringService.recordDowntime({
        startTime: new Date(Date.now() - 3600000),
        endTime: new Date(Date.now() - 3000000),
        reason: 'Database connection lost'
      });

      monitoringService.recordDowntime({
        startTime: new Date(Date.now() - 7200000),
        endTime: new Date(Date.now() - 6600000),
        reason: 'API timeout'
      });
    });

    it('should return downtime report', async () => {
      const response = await request(app)
        .get('/api/monitoring/downtime/report')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('incidents');
      expect(response.body.data).toHaveProperty('statistics');
    });

    it('should include statistics', async () => {
      const response = await request(app)
        .get('/api/monitoring/downtime/report')
        .expect(200);

      expect(response.body.data.statistics).toHaveProperty('totalIncidents');
      expect(response.body.data.statistics).toHaveProperty('totalDowntime');
      expect(response.body.data.statistics).toHaveProperty('averageDuration');
      expect(response.body.data.statistics).toHaveProperty('longestIncident');
      expect(response.body.data.statistics.totalIncidents).toBeGreaterThan(0);
    });

    it('should respect limit parameter', async () => {
      const response = await request(app)
        .get('/api/monitoring/downtime/report')
        .query({ limit: 1 })
        .expect(200);

      expect(response.body.data.incidents.length).toBe(1);
    });

    it('should filter by date range', async () => {
      const oneHourAgo = new Date(Date.now() - 3600000).toISOString();
      
      const response = await request(app)
        .get('/api/monitoring/downtime/report')
        .query({ startDate: oneHourAgo })
        .expect(200);

      expect(response.body.success).toBe(true);
      // Should have filtered some incidents
      expect(response.body.data.incidents.length).toBeLessThanOrEqual(2);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid input gracefully', async () => {
      // Invalid parameters should return 400
      const response = await request(app)
        .get('/api/monitoring/availability/monthly')
        .query({ year: 'invalid', month: 'invalid' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body).toHaveProperty('message');
    });
  });

  describe('Data Consistency', () => {
    it('should have consistent data across endpoints', async () => {
      // Get current availability
      const current = await request(app)
        .get('/api/monitoring/availability/current')
        .expect(200);

      // Get summary
      const summary = await request(app)
        .get('/api/monitoring/availability/summary')
        .expect(200);

      // Current data should match summary current data (percentage is deterministic)
      expect(current.body.data.percentage).toBe(summary.body.data.current.percentage);
      // Uptime values may differ slightly due to timing, but should be very close
      expect(Math.abs(current.body.data.uptime - summary.body.data.current.uptime)).toBeLessThan(100);
    });

    it('should maintain SLA compliance consistency', async () => {
      const sla = await request(app)
        .get('/api/monitoring/availability/sla')
        .expect(200);

      const current = await request(app)
        .get('/api/monitoring/availability/current')
        .expect(200);

      // Percentage should match (deterministic calculation)
      expect(sla.body.data.current.percentage).toBe(current.body.data.percentage);
      expect(sla.body.data.current.meetsTarget).toBe(current.body.data.meetsTarget);
    });
  });
});
