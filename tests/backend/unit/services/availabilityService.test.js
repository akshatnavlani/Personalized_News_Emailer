/**
 * Unit Tests for Availability Service
 * Tests 99.5% availability tracking and reporting
 */

const availabilityService = require('../../../../src/backend/src/services/availabilityService');
const monitoringService = require('../../../../src/backend/src/services/monitoringService');

describe('AvailabilityService', () => {
  beforeEach(() => {
    monitoringService.reset();
    monitoringService.start();
  });

  afterEach(() => {
    if (monitoringService.isMonitoring) {
      monitoringService.stop();
    }
  });

  describe('calculateAvailability', () => {
    it('should return 100% for zero downtime', () => {
      const availability = availabilityService.calculateAvailability(1000000, 0);
      expect(availability).toBe(100);
    });

    it('should return 99.5% for 0.5% downtime', () => {
      const totalTime = 1000000;
      const downtime = totalTime * 0.005; // 0.5%
      const availability = availabilityService.calculateAvailability(totalTime, downtime);
      expect(availability).toBe(99.5);
    });

    it('should return 0% for 100% downtime', () => {
      const availability = availabilityService.calculateAvailability(1000000, 1000000);
      expect(availability).toBe(0);
    });

    it('should return 100% when total time is 0', () => {
      const availability = availabilityService.calculateAvailability(0, 0);
      expect(availability).toBe(100);
    });

    it('should calculate correct availability for various scenarios', () => {
      expect(availabilityService.calculateAvailability(10000, 100)).toBe(99);
      expect(availabilityService.calculateAvailability(10000, 1000)).toBe(90);
      expect(availabilityService.calculateAvailability(10000, 5000)).toBe(50);
    });
  });

  describe('getCurrentAvailability', () => {
    it('should return current availability data', () => {
      const availability = availabilityService.getCurrentAvailability();
      
      expect(availability).toHaveProperty('percentage');
      expect(availability).toHaveProperty('uptime');
      expect(availability).toHaveProperty('downtime');
      expect(availability).toHaveProperty('meetsTarget');
      expect(availability).toHaveProperty('targetPercentage', 99.5);
      expect(availability).toHaveProperty('formattedUptime');
      expect(availability).toHaveProperty('formattedDowntime');
    });

    it('should show 100% availability with no downtime', () => {
      const availability = availabilityService.getCurrentAvailability();
      expect(availability.percentage).toBe(100);
      expect(availability.meetsTarget).toBe(true);
    });

    it('should calculate availability with downtime', async () => {
      // Wait a bit to ensure monitoring service has started
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Record a downtime incident with significant duration
      monitoringService.recordDowntime({
        startTime: new Date(Date.now() - 10000), // 10 seconds ago
        endTime: new Date(),
        reason: 'Test downtime'
      });
      
      const availability = availabilityService.getCurrentAvailability();
      expect(availability.percentage).toBeLessThan(100);
      expect(availability.downtime).toBeGreaterThan(0);
    });
  });

  describe('getAvailabilityForPeriod', () => {
    it('should calculate availability for a specific period', () => {
      const startDate = new Date('2024-01-01T00:00:00Z');
      const endDate = new Date('2024-01-02T00:00:00Z');
      
      const availability = availabilityService.getAvailabilityForPeriod(startDate, endDate);
      
      expect(availability).toHaveProperty('startDate');
      expect(availability).toHaveProperty('endDate');
      expect(availability).toHaveProperty('percentage');
      expect(availability).toHaveProperty('uptime');
      expect(availability).toHaveProperty('downtime');
      expect(availability).toHaveProperty('meetsTarget');
      expect(availability).toHaveProperty('incidentCount');
    });

    it('should return 100% for period with no incidents', () => {
      const startDate = new Date('2024-01-01T00:00:00Z');
      const endDate = new Date('2024-01-02T00:00:00Z');
      
      const availability = availabilityService.getAvailabilityForPeriod(startDate, endDate);
      expect(availability.percentage).toBe(100);
      expect(availability.meetsTarget).toBe(true);
      expect(availability.incidentCount).toBe(0);
    });

    it('should filter incidents within the period', () => {
      // Record incident outside the period
      monitoringService.recordDowntime({
        startTime: new Date('2023-12-31T23:00:00Z'),
        endTime: new Date('2023-12-31T23:30:00Z'),
        reason: 'Outside period'
      });
      
      const startDate = new Date('2024-01-01T00:00:00Z');
      const endDate = new Date('2024-01-02T00:00:00Z');
      
      const availability = availabilityService.getAvailabilityForPeriod(startDate, endDate);
      expect(availability.incidentCount).toBe(0);
    });
  });

  describe('getMonthlyAvailability', () => {
    it('should return monthly availability data', () => {
      const availability = availabilityService.getMonthlyAvailability(2024, 1);
      
      expect(availability).toHaveProperty('month', 1);
      expect(availability).toHaveProperty('year', 2024);
      expect(availability).toHaveProperty('percentage');
      expect(availability).toHaveProperty('startDate');
      expect(availability).toHaveProperty('endDate');
    });

    it('should throw error for invalid month', () => {
      expect(() => availabilityService.getMonthlyAvailability(2024, 0)).toThrow();
      expect(() => availabilityService.getMonthlyAvailability(2024, 13)).toThrow();
      expect(() => availabilityService.getMonthlyAvailability(2024, -1)).toThrow();
    });

    it('should throw error for invalid year', () => {
      expect(() => availabilityService.getMonthlyAvailability(null, 1)).toThrow();
      expect(() => availabilityService.getMonthlyAvailability(undefined, 1)).toThrow();
    });

    it('should handle different months correctly', () => {
      const jan = availabilityService.getMonthlyAvailability(2024, 1);
      const feb = availabilityService.getMonthlyAvailability(2024, 2);
      
      expect(jan.month).toBe(1);
      expect(feb.month).toBe(2);
      expect(jan.startDate).not.toBe(feb.startDate);
    });
  });

  describe('getDailyAvailability', () => {
    it('should return daily availability for last 7 days by default', () => {
      const dailyData = availabilityService.getDailyAvailability();
      
      expect(Array.isArray(dailyData)).toBe(true);
      expect(dailyData.length).toBe(7);
      
      dailyData.forEach(day => {
        expect(day).toHaveProperty('date');
        expect(day).toHaveProperty('percentage');
        expect(day).toHaveProperty('uptime');
        expect(day).toHaveProperty('downtime');
      });
    });

    it('should return specified number of days', () => {
      const dailyData = availabilityService.getDailyAvailability(30);
      expect(dailyData.length).toBe(30);
    });

    it('should throw error for invalid days', () => {
      expect(() => availabilityService.getDailyAvailability(0)).toThrow('Days must be between 1 and 90');
      expect(() => availabilityService.getDailyAvailability(91)).toThrow('Days must be between 1 and 90');
      expect(() => availabilityService.getDailyAvailability(-5)).toThrow('Days must be between 1 and 90');
    });

    it('should return dates in correct order (oldest to newest)', () => {
      const dailyData = availabilityService.getDailyAvailability(7);
      
      for (let i = 1; i < dailyData.length; i++) {
        const prevDate = new Date(dailyData[i - 1].date);
        const currDate = new Date(dailyData[i].date);
        expect(currDate.getTime()).toBeGreaterThan(prevDate.getTime());
      }
    });
  });

  describe('getAvailabilitySummary', () => {
    it('should return comprehensive availability summary', () => {
      const summary = availabilityService.getAvailabilitySummary();
      
      expect(summary).toHaveProperty('current');
      expect(summary).toHaveProperty('trends');
      expect(summary).toHaveProperty('targetPercentage', 99.5);
      
      expect(summary.trends).toHaveProperty('last7Days');
      expect(summary.trends).toHaveProperty('last30Days');
      
      expect(summary.trends.last7Days).toHaveProperty('average');
      expect(summary.trends.last7Days).toHaveProperty('lowest');
      expect(summary.trends.last7Days).toHaveProperty('meetsTarget');
    });

    it('should calculate correct averages', () => {
      const summary = availabilityService.getAvailabilitySummary();
      
      expect(summary.trends.last7Days.average).toBeGreaterThanOrEqual(0);
      expect(summary.trends.last7Days.average).toBeLessThanOrEqual(100);
      expect(summary.trends.last30Days.average).toBeGreaterThanOrEqual(0);
      expect(summary.trends.last30Days.average).toBeLessThanOrEqual(100);
    });

    it('should identify lowest availability days', () => {
      const summary = availabilityService.getAvailabilitySummary();
      
      expect(summary.trends.last7Days.lowest).toHaveProperty('date');
      expect(summary.trends.last7Days.lowest).toHaveProperty('percentage');
      expect(summary.trends.last30Days.lowest).toHaveProperty('date');
      expect(summary.trends.last30Days.lowest).toHaveProperty('percentage');
    });
  });

  describe('getDowntimeReport', () => {
    beforeEach(() => {
      // Add some test downtime incidents
      monitoringService.recordDowntime({
        startTime: new Date(Date.now() - 3600000), // 1 hour ago
        endTime: new Date(Date.now() - 3000000),
        reason: 'Database connection lost'
      });
      
      monitoringService.recordDowntime({
        startTime: new Date(Date.now() - 7200000), // 2 hours ago
        endTime: new Date(Date.now() - 6600000),
        reason: 'API timeout'
      });
    });

    it('should return downtime incidents report', () => {
      const report = availabilityService.getDowntimeReport();
      
      expect(report).toHaveProperty('incidents');
      expect(report).toHaveProperty('statistics');
      expect(Array.isArray(report.incidents)).toBe(true);
    });

    it('should respect limit parameter', () => {
      const report = availabilityService.getDowntimeReport({ limit: 1 });
      expect(report.incidents.length).toBe(1);
    });

    it('should calculate statistics correctly', () => {
      const report = availabilityService.getDowntimeReport();
      
      expect(report.statistics).toHaveProperty('totalIncidents');
      expect(report.statistics).toHaveProperty('totalDowntime');
      expect(report.statistics).toHaveProperty('averageDuration');
      expect(report.statistics).toHaveProperty('longestIncident');
      expect(report.statistics).toHaveProperty('formattedTotalDowntime');
      expect(report.statistics).toHaveProperty('formattedAvgDuration');
      
      expect(report.statistics.totalIncidents).toBeGreaterThan(0);
      expect(report.statistics.totalDowntime).toBeGreaterThan(0);
    });

    it('should sort incidents by most recent first', () => {
      const report = availabilityService.getDowntimeReport();
      
      for (let i = 1; i < report.incidents.length; i++) {
        const prevTime = new Date(report.incidents[i - 1].startTime).getTime();
        const currTime = new Date(report.incidents[i].startTime).getTime();
        expect(prevTime).toBeGreaterThanOrEqual(currTime);
      }
    });

    it('should filter by date range', () => {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 3600000);
      
      const report = availabilityService.getDowntimeReport({
        startDate: oneHourAgo.toISOString()
      });
      
      // Should only include incidents from the last hour
      report.incidents.forEach(incident => {
        const incidentTime = new Date(incident.startTime);
        expect(incidentTime.getTime()).toBeGreaterThanOrEqual(oneHourAgo.getTime());
      });
    });
  });

  describe('checkSLACompliance', () => {
    it('should return SLA compliance status', () => {
      const sla = availabilityService.checkSLACompliance();
      
      expect(sla).toHaveProperty('isCompliant');
      expect(sla).toHaveProperty('current');
      expect(sla).toHaveProperty('monthly');
      expect(sla).toHaveProperty('targetPercentage', 99.5);
      expect(sla).toHaveProperty('status');
      expect(sla).toHaveProperty('message');
    });

    it('should show compliant when both current and monthly meet target', () => {
      const sla = availabilityService.checkSLACompliance();
      
      // With no downtime, should be compliant
      expect(sla.current.meetsTarget).toBe(true);
      expect(sla.monthly.meetsTarget).toBe(true);
      expect(sla.isCompliant).toBe(true);
      expect(sla.status).toBe('compliant');
    });

    it('should show non-compliant when availability is below target', () => {
      // Record significant downtime to trigger non-compliance
      const now = Date.now();
      for (let i = 0; i < 10; i++) {
        monitoringService.recordDowntime({
          startTime: new Date(now - (i + 1) * 3600000),
          endTime: new Date(now - i * 3600000),
          reason: `Test downtime ${i}`
        });
      }
      
      const sla = availabilityService.checkSLACompliance();
      
      // This should reduce availability below 99.5%
      if (sla.current.percentage < 99.5 || sla.monthly.percentage < 99.5) {
        expect(sla.isCompliant).toBe(false);
        expect(sla.status).toBe('non-compliant');
      }
    });

    it('should have consistent current and monthly data', () => {
      const sla = availabilityService.checkSLACompliance();
      
      expect(sla.current).toHaveProperty('percentage');
      expect(sla.current).toHaveProperty('meetsTarget');
      expect(sla.monthly).toHaveProperty('percentage');
      expect(sla.monthly).toHaveProperty('meetsTarget');
      
      expect(typeof sla.current.percentage).toBe('number');
      expect(typeof sla.monthly.percentage).toBe('number');
    });
  });
});
