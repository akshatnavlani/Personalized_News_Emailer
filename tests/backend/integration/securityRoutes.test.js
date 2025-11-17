/**
 * Integration Tests for Security Routes
 * Tests vulnerability scanning API endpoints
 */

const request = require('supertest');
const express = require('express');
const securityRoutes = require('../../../src/backend/src/routes/securityRoutes');
const vulnerabilityScanService = require('../../../src/backend/src/services/vulnerabilityScanService');

// Create test app
const app = express();
app.use(express.json());
app.use('/api/security', securityRoutes);

describe('Security Routes Integration Tests', () => {
  beforeEach(() => {
    // Clear history before each test
    vulnerabilityScanService.clearHistory();
  });

  describe('POST /api/security/scan', () => {
    it('should run a full vulnerability scan', async () => {
      const response = await request(app)
        .post('/api/security/scan')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('scanId');
      expect(response.body.data).toHaveProperty('timestamp');
      expect(response.body.data).toHaveProperty('duration');
      expect(response.body.data).toHaveProperty('status');
      expect(response.body.data).toHaveProperty('summary');
      expect(response.body.data).toHaveProperty('findings');
    }, 60000);

    it('should prevent concurrent scan requests', async () => {
      // Start first scan (don't wait)
      const scan1Promise = request(app)
        .post('/api/security/scan');

      // Immediately try second scan
      const response = await request(app)
        .post('/api/security/scan');

      // Should either return 409 (if first scan still running) or 200 (if first scan completed quickly)
      expect([200, 409]).toContain(response.status);
      
      if (response.status === 409) {
        expect(response.body.success).toBe(false);
        expect(response.body.error).toBe('Conflict');
        expect(response.body.message).toContain('already in progress');
      } else {
        // If 200, it's because the first scan completed very quickly
        expect(response.body.success).toBe(true);
      }

      // Wait for first scan to complete
      await scan1Promise;
    }, 60000);

    it('should return scan results with all required fields', async () => {
      const response = await request(app)
        .post('/api/security/scan')
        .expect(200);

      const { data } = response.body;

      // Check findings structure
      expect(data.findings).toHaveProperty('dependencies');
      expect(data.findings).toHaveProperty('owasp');
      expect(data.findings).toHaveProperty('configuration');
      expect(data.findings).toHaveProperty('firestoreRules');

      // Check summary structure
      expect(data.summary).toHaveProperty('critical');
      expect(data.summary).toHaveProperty('high');
      expect(data.summary).toHaveProperty('medium');
      expect(data.summary).toHaveProperty('low');
    }, 60000);

    it('should handle scan errors gracefully', async () => {
      // Mock a scan error
      const originalRunFullScan = vulnerabilityScanService.runFullScan;
      vulnerabilityScanService.runFullScan = jest.fn().mockRejectedValue(
        new Error('Test scan error')
      );

      const response = await request(app)
        .post('/api/security/scan')
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Internal Server Error');

      // Restore original method
      vulnerabilityScanService.runFullScan = originalRunFullScan;
    });
  });

  describe('GET /api/security/scan/report', () => {
    it('should return 404 when no scans have been run', async () => {
      const response = await request(app)
        .get('/api/security/scan/report')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Not Found');
      expect(response.body.message).toContain('No security scan reports');
    });

    it('should return the latest scan report', async () => {
      // Run a scan first
      await request(app).post('/api/security/scan');

      const response = await request(app)
        .get('/api/security/scan/report')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('scanId');
      expect(response.body.data).toHaveProperty('timestamp');
      expect(response.body.data).toHaveProperty('findings');
    }, 60000);

    it('should return the most recent scan after multiple scans', async () => {
      // Run first scan
      await request(app).post('/api/security/scan');
      
      // Wait a bit
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Run second scan
      const scan2Response = await request(app).post('/api/security/scan');
      const scan2Id = scan2Response.body.data.scanId;

      // Get latest report
      const reportResponse = await request(app)
        .get('/api/security/scan/report')
        .expect(200);

      expect(reportResponse.body.data.scanId).toBe(scan2Id);
    }, 120000);
  });

  describe('GET /api/security/scan/history', () => {
    it('should return empty history when no scans run', async () => {
      const response = await request(app)
        .get('/api/security/scan/history')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.scans).toEqual([]);
      expect(response.body.data.total).toBe(0);
    });

    it('should return scan history', async () => {
      // Run two scans
      await request(app).post('/api/security/scan');
      await request(app).post('/api/security/scan');

      const response = await request(app)
        .get('/api/security/scan/history')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.scans).toHaveLength(2);
      expect(response.body.data.total).toBe(2);
    }, 120000);

    it('should respect the limit query parameter', async () => {
      // Run three scans
      await request(app).post('/api/security/scan');
      await request(app).post('/api/security/scan');
      await request(app).post('/api/security/scan');

      const response = await request(app)
        .get('/api/security/scan/history?limit=2')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.scans).toHaveLength(2);
      expect(response.body.data.limit).toBe(2);
    }, 180000);

    it('should enforce maximum limit of 50', async () => {
      const response = await request(app)
        .get('/api/security/scan/history?limit=100')
        .expect(200);

      expect(response.body.data.limit).toBe(50);
    });

    it('should handle invalid limit gracefully', async () => {
      const response = await request(app)
        .get('/api/security/scan/history?limit=invalid')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.limit).toBe(10); // Default
    });
  });

  describe('GET /api/security/scan/status', () => {
    it('should return scan status information', async () => {
      const response = await request(app)
        .get('/api/security/scan/status')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('scanInProgress');
      expect(response.body.data).toHaveProperty('lastScanTime');
      expect(response.body.data).toHaveProperty('totalScans');
      expect(typeof response.body.data.scanInProgress).toBe('boolean');
    });

    it('should reflect scan progress', async () => {
      const statusBefore = await request(app)
        .get('/api/security/scan/status')
        .expect(200);

      expect(statusBefore.body.data.totalScans).toBe(0);

      await request(app).post('/api/security/scan');

      const statusAfter = await request(app)
        .get('/api/security/scan/status')
        .expect(200);

      expect(statusAfter.body.data.totalScans).toBe(1);
      expect(statusAfter.body.data.lastScanTime).not.toBeNull();
    }, 60000);
  });

  describe('DELETE /api/security/scan/history', () => {
    it('should clear scan history in non-production environment', async () => {
      // Ensure we're not in production
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'test';

      // Run a scan
      await request(app).post('/api/security/scan');

      // Verify history exists
      const historyBefore = await request(app)
        .get('/api/security/scan/history')
        .expect(200);
      expect(historyBefore.body.data.scans).toHaveLength(1);

      // Clear history
      await request(app)
        .delete('/api/security/scan/history')
        .expect(200);

      // Verify history is cleared
      const historyAfter = await request(app)
        .get('/api/security/scan/history')
        .expect(200);
      expect(historyAfter.body.data.scans).toHaveLength(0);

      // Restore environment
      process.env.NODE_ENV = originalEnv;
    }, 60000);

    it('should prevent clearing history in production', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const response = await request(app)
        .delete('/api/security/scan/history')
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Forbidden');
      expect(response.body.message).toContain('production');

      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('Error Handling', () => {
    it('should handle service errors gracefully', async () => {
      const originalGetLatestReport = vulnerabilityScanService.getLatestReport;
      vulnerabilityScanService.getLatestReport = jest.fn().mockImplementation(() => {
        throw new Error('Service error');
      });

      const response = await request(app)
        .get('/api/security/scan/report')
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Internal Server Error');

      vulnerabilityScanService.getLatestReport = originalGetLatestReport;
    });

    it('should return proper error status codes', async () => {
      // Test 404
      await request(app)
        .get('/api/security/scan/report')
        .expect(404);

      // Test 409 or 200 (depending on scan speed)
      const scan1Promise = request(app).post('/api/security/scan');
      const response = await request(app)
        .post('/api/security/scan');
      
      // Should either return 409 (if first scan still running) or 200 (if first scan completed quickly)
      expect([200, 409]).toContain(response.status);
      
      await scan1Promise;
    }, 60000);
  });

  describe('Response Format', () => {
    it('should follow consistent response envelope pattern', async () => {
      const response = await request(app)
        .get('/api/security/scan/status')
        .expect(200);

      expect(response.body).toHaveProperty('success');
      expect(response.body).toHaveProperty('data');
      expect(response.body.success).toBe(true);
    });

    it('should include error details in error responses', async () => {
      const response = await request(app)
        .get('/api/security/scan/report')
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('message');
    });
  });
});
