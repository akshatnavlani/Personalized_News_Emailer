/**
 * Performance Routes
 * 
 * API endpoints for performance monitoring and testing:
 * - Record page load metrics
 * - Record API call performance
 * - Record Web Vitals
 * - Record Lighthouse scores
 * - Retrieve performance metrics
 * - Generate performance reports
 * 
 * SM-20 Checkpoint 1: Performance Testing Infrastructure
 */

const express = require('express');
const router = express.Router();
const performanceTestingService = require('../services/performanceTestingService');

/**
 * POST /api/performance/page-load
 * Record page load metrics
 */
router.post('/page-load', (req, res) => {
  try {
    const metrics = req.body;

    if (!metrics || !metrics.url || typeof metrics.loadTime !== 'number') {
      return res.status(400).json({
        success: false,
        error: 'Invalid metrics: url and loadTime are required'
      });
    }

    const result = performanceTestingService.recordPageLoad(metrics);

    res.status(200).json(result);
  } catch (error) {
    console.error('Error recording page load:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/performance/api-call
 * Record API call performance
 */
router.post('/api-call', (req, res) => {
  try {
    const metrics = req.body;

    if (!metrics || !metrics.endpoint || typeof metrics.responseTime !== 'number') {
      return res.status(400).json({
        success: false,
        error: 'Invalid metrics: endpoint and responseTime are required'
      });
    }

    const result = performanceTestingService.recordApiCall(metrics);

    res.status(200).json(result);
  } catch (error) {
    console.error('Error recording API call:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/performance/web-vitals
 * Record Web Vitals metrics
 */
router.post('/web-vitals', (req, res) => {
  try {
    const vitals = req.body;

    if (!vitals || !vitals.url) {
      return res.status(400).json({
        success: false,
        error: 'Invalid Web Vitals: url is required'
      });
    }

    const result = performanceTestingService.recordWebVitals(vitals);

    res.status(200).json(result);
  } catch (error) {
    console.error('Error recording Web Vitals:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/performance/lighthouse
 * Record Lighthouse score
 */
router.post('/lighthouse', (req, res) => {
  try {
    const score = req.body;

    if (!score || !score.url || typeof score.performance !== 'number') {
      return res.status(400).json({
        success: false,
        error: 'Invalid Lighthouse score: url and performance score are required'
      });
    }

    const result = performanceTestingService.recordLighthouseScore(score);

    res.status(200).json(result);
  } catch (error) {
    console.error('Error recording Lighthouse score:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/performance/metrics
 * Get performance metrics
 * Query params:
 * - type: pageLoads, apiCalls, webVitals, lighthouseScores
 * - limit: number of records
 * - url: filter by URL
 */
router.get('/metrics', (req, res) => {
  try {
    const { type, limit, url } = req.query;

    const options = {};
    if (type) options.type = type;
    if (limit) options.limit = parseInt(limit, 10);
    if (url) options.url = url;

    const result = performanceTestingService.getMetrics(options);

    res.status(200).json(result);
  } catch (error) {
    console.error('Error getting metrics:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/performance/report
 * Generate performance report
 * Query params:
 * - timeRange: time range in milliseconds (default: 3600000 = 1 hour)
 */
router.get('/report', (req, res) => {
  try {
    const { timeRange } = req.query;

    const options = {};
    if (timeRange) options.timeRange = parseInt(timeRange, 10);

    const result = performanceTestingService.getPerformanceReport(options);

    res.status(200).json(result);
  } catch (error) {
    console.error('Error generating report:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/performance/budgets
 * Get current performance budgets
 */
router.get('/budgets', (req, res) => {
  try {
    const budgets = performanceTestingService.budgets;

    res.status(200).json({
      success: true,
      budgets
    });
  } catch (error) {
    console.error('Error getting budgets:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * PUT /api/performance/budgets
 * Update performance budgets
 */
router.put('/budgets', (req, res) => {
  try {
    const newBudgets = req.body;

    if (!newBudgets || typeof newBudgets !== 'object' || Array.isArray(newBudgets) ||
        Object.keys(newBudgets).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid budgets: must be a non-empty object'
      });
    }

    const result = performanceTestingService.updateBudgets(newBudgets);

    res.status(200).json(result);
  } catch (error) {
    console.error('Error updating budgets:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * DELETE /api/performance/metrics
 * Clear metrics history
 * Query params:
 * - type: specific metric type to clear (optional)
 */
router.delete('/metrics', (req, res) => {
  try {
    const { type } = req.query;

    const result = performanceTestingService.clearMetrics(type || null);

    res.status(200).json(result);
  } catch (error) {
    console.error('Error clearing metrics:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
