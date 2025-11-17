/**
 * Monitoring Routes
 * Endpoints for system monitoring and health checks
 */

const express = require('express');
const router = express.Router();
const monitoringService = require('../services/monitoringService');

/**
 * GET /api/monitoring/health
 * Basic health check endpoint
 */
router.get('/health', (req, res) => {
  const status = monitoringService.getSystemStatus();
  
  const httpStatus = status.status === 'healthy' ? 200 : 
                     status.status === 'degraded' ? 200 : 503;
  
  res.status(httpStatus).json({
    success: true,
    data: status
  });
});

/**
 * GET /api/monitoring/health/detailed
 * Detailed health check with all service statuses
 */
router.get('/health/detailed', async (req, res) => {
  try {
    const healthChecks = await monitoringService.performHealthChecks();
    const metrics = monitoringService.getMetrics();
    
    res.status(200).json({
      success: true,
      data: {
        overallStatus: monitoringService.getSystemStatus().status,
        services: healthChecks,
        uptime: metrics.uptime,
        requests: metrics.requests,
        performance: metrics.performance,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error performing health checks:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform health checks'
    });
  }
});

/**
 * GET /api/monitoring/metrics
 * Get all system metrics
 */
router.get('/metrics', (req, res) => {
  try {
    const metrics = monitoringService.getMetrics();
    
    res.status(200).json({
      success: true,
      data: metrics
    });
  } catch (error) {
    console.error('Error fetching metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch metrics'
    });
  }
});

/**
 * GET /api/monitoring/uptime
 * Get system uptime information
 */
router.get('/uptime', (req, res) => {
  try {
    const metrics = monitoringService.getMetrics();
    
    res.status(200).json({
      success: true,
      data: {
        uptime: metrics.uptime,
        startTime: metrics.monitoring.startTime,
        isMonitoring: metrics.monitoring.isActive
      }
    });
  } catch (error) {
    console.error('Error fetching uptime:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch uptime'
    });
  }
});

/**
 * GET /api/monitoring/performance
 * Get performance metrics
 */
router.get('/performance', (req, res) => {
  try {
    const metrics = monitoringService.getMetrics();
    
    res.status(200).json({
      success: true,
      data: {
        requests: metrics.requests,
        performance: metrics.performance,
        requestsPerMinute: monitoringService.calculateRequestsPerMinute()
      }
    });
  } catch (error) {
    console.error('Error fetching performance metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch performance metrics'
    });
  }
});

/**
 * POST /api/monitoring/downtime
 * Record a downtime incident (admin only - add auth later)
 */
router.post('/downtime', (req, res) => {
  try {
    // Validate request body exists
    if (!req.body || typeof req.body !== 'object') {
      return res.status(400).json({
        success: false,
        error: 'Invalid request body'
      });
    }
    
    const { startTime, endTime, reason } = req.body;
    
    if (!startTime) {
      return res.status(400).json({
        success: false,
        error: 'Start time is required'
      });
    }
    
    monitoringService.recordDowntime({
      startTime: new Date(startTime),
      endTime: endTime ? new Date(endTime) : null,
      reason: reason || 'Unknown'
    });
    
    res.status(200).json({
      success: true,
      message: 'Downtime incident recorded',
      data: monitoringService.getMetrics().downtime
    });
  } catch (error) {
    console.error('Error recording downtime:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to record downtime incident'
    });
  }
});

/**
 * POST /api/monitoring/reset
 * Reset monitoring metrics (admin only - for testing)
 * Only available in non-production environments
 */
router.post('/reset', (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({
      success: false,
      error: 'Cannot reset metrics in production'
    });
  }
  
  try {
    monitoringService.reset();
    
    res.status(200).json({
      success: true,
      message: 'Monitoring metrics reset successfully'
    });
  } catch (error) {
    console.error('Error resetting metrics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to reset metrics'
    });
  }
});

// ============================================
// Availability Tracking Routes
// ============================================

const availabilityService = require('../services/availabilityService');

/**
 * GET /api/monitoring/availability/current
 * Get current system availability percentage
 */
router.get('/availability/current', (req, res) => {
  try {
    const availability = availabilityService.getCurrentAvailability();
    res.json({
      success: true,
      data: availability
    });
  } catch (error) {
    console.error('Error getting current availability:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get current availability',
      error: error.message
    });
  }
});

/**
 * GET /api/monitoring/availability/summary
 * Get availability summary with trends
 */
router.get('/availability/summary', (req, res) => {
  try {
    const summary = availabilityService.getAvailabilitySummary();
    res.json({
      success: true,
      data: summary
    });
  } catch (error) {
    console.error('Error getting availability summary:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get availability summary',
      error: error.message
    });
  }
});

/**
 * GET /api/monitoring/availability/daily
 * Get daily availability for the last N days
 */
router.get('/availability/daily', (req, res) => {
  try {
    const days = req.query.days ? parseInt(req.query.days) : 7;
    
    if (days < 1 || days > 90 || isNaN(days)) {
      return res.status(400).json({
        success: false,
        message: 'Days must be between 1 and 90'
      });
    }
    
    const dailyData = availabilityService.getDailyAvailability(days);
    res.json({
      success: true,
      data: dailyData
    });
  } catch (error) {
    console.error('Error getting daily availability:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get daily availability',
      error: error.message
    });
  }
});

/**
 * GET /api/monitoring/availability/monthly
 * Get monthly availability report
 */
router.get('/availability/monthly', (req, res) => {
  try {
    const year = parseInt(req.query.year);
    const month = parseInt(req.query.month);
    
    if (!year || !month) {
      return res.status(400).json({
        success: false,
        message: 'Year and month are required'
      });
    }
    
    const monthlyData = availabilityService.getMonthlyAvailability(year, month);
    res.json({
      success: true,
      data: monthlyData
    });
  } catch (error) {
    console.error('Error getting monthly availability:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get monthly availability',
      error: error.message
    });
  }
});

/**
 * GET /api/monitoring/availability/sla
 * Check SLA compliance (99.5% target)
 */
router.get('/availability/sla', (req, res) => {
  try {
    const slaStatus = availabilityService.checkSLACompliance();
    res.json({
      success: true,
      data: slaStatus
    });
  } catch (error) {
    console.error('Error checking SLA compliance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check SLA compliance',
      error: error.message
    });
  }
});

/**
 * GET /api/monitoring/downtime/report
 * Get downtime incidents report
 */
router.get('/downtime/report', (req, res) => {
  try {
    const options = {
      limit: parseInt(req.query.limit) || 10,
      startDate: req.query.startDate,
      endDate: req.query.endDate
    };
    
    const report = availabilityService.getDowntimeReport(options);
    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('Error getting downtime report:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get downtime report',
      error: error.message
    });
  }
});

module.exports = router;
