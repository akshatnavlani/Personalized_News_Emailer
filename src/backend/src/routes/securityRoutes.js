/**
 * Security Routes
 * API endpoints for vulnerability scanning and security monitoring
 */

const express = require('express');
const router = express.Router();
const vulnerabilityScanService = require('../services/vulnerabilityScanService');

/**
 * POST /api/security/scan
 * Run comprehensive vulnerability scan
 * 
 * @returns {Object} Scan results with vulnerability details
 */
router.post('/scan', async (req, res) => {
  try {
    console.log('📡 Security scan requested');
    
    const scanResults = await vulnerabilityScanService.runFullScan();
    
    res.status(200).json({
      success: true,
      data: scanResults
    });
  } catch (error) {
    console.error('❌ Security scan error:', error.message);
    
    if (error.message === 'Scan already in progress') {
      return res.status(409).json({
        success: false,
        error: 'Conflict',
        message: 'A security scan is already in progress. Please wait for it to complete.'
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to complete security scan',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * GET /api/security/scan/report
 * Get latest security scan report
 * 
 * @returns {Object} Latest scan results or null if no scans performed
 */
router.get('/scan/report', (req, res) => {
  try {
    const report = vulnerabilityScanService.getLatestReport();
    
    if (!report) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'No security scan reports available. Run a scan first.'
      });
    }
    
    res.status(200).json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('❌ Error fetching scan report:', error.message);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to fetch scan report'
    });
  }
});

/**
 * GET /api/security/scan/history
 * Get security scan history
 * 
 * @query {number} limit - Number of scans to return (default: 10, max: 50)
 * @returns {Array} Array of historical scan results
 */
router.get('/scan/history', (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    const history = vulnerabilityScanService.getHistory(limit);
    
    res.status(200).json({
      success: true,
      data: {
        scans: history,
        total: history.length,
        limit: limit
      }
    });
  } catch (error) {
    console.error('❌ Error fetching scan history:', error.message);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to fetch scan history'
    });
  }
});

/**
 * GET /api/security/scan/status
 * Get current scan status
 * 
 * @returns {Object} Scan status information
 */
router.get('/scan/status', (req, res) => {
  try {
    const status = vulnerabilityScanService.getScanStatus();
    
    res.status(200).json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('❌ Error fetching scan status:', error.message);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to fetch scan status'
    });
  }
});

/**
 * DELETE /api/security/scan/history
 * Clear scan history (development/testing only)
 * 
 * @returns {Object} Success confirmation
 */
router.delete('/scan/history', (req, res) => {
  try {
    // Only allow in development/test environments
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: 'Cannot clear scan history in production environment'
      });
    }
    
    vulnerabilityScanService.clearHistory();
    
    res.status(200).json({
      success: true,
      message: 'Scan history cleared successfully'
    });
  } catch (error) {
    console.error('❌ Error clearing scan history:', error.message);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to clear scan history'
    });
  }
});

module.exports = router;
