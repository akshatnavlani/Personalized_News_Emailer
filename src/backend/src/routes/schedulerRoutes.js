const express = require('express');
const router = express.Router();
const emailScheduler = require('../services/emailScheduler');
const emailService = require('../services/emailService');

/**
 * GET /api/scheduler/status
 * Get scheduler status
 */
router.get('/status', (req, res) => {
  try {
    const status = emailScheduler.getStatus();
    res.json({
      success: true,
      ...status
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/scheduler/debug
 * Get detailed debug information
 */
router.get('/debug', async (req, res) => {
  try {
    const status = emailScheduler.getStatus();
    const currentTime = new Date();
    
    // Test email service connection
    let emailServiceStatus = 'Not initialized';
    try {
      await emailService.initialize();
      emailServiceStatus = 'Connected';
    } catch (error) {
      emailServiceStatus = `Error: ${error.message}`;
    }
    
    res.json({
      success: true,
      timestamp: currentTime.toISOString(),
      localTime: currentTime.toLocaleString(),
      currentTime: {
        hour: currentTime.getHours(),
        minute: currentTime.getMinutes(),
        formatted: `${currentTime.getHours()}:${String(currentTime.getMinutes()).padStart(2, '0')}`
      },
      scheduler: status,
      emailService: {
        status: emailServiceStatus,
        user: process.env.EMAIL_USER,
        service: process.env.EMAIL_SERVICE,
        passwordConfigured: !!process.env.EMAIL_PASSWORD
      },
      environment: {
        NODE_ENV: process.env.NODE_ENV,
        PORT: process.env.PORT
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message,
      stack: error.stack
    });
  }
});

/**
 * POST /api/scheduler/start
 * Start the email scheduler
 */
router.post('/start', (req, res) => {
  try {
    emailScheduler.start();
    res.json({
      success: true,
      message: 'Email scheduler started',
      status: emailScheduler.getStatus()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/scheduler/stop
 * Stop the email scheduler
 */
router.post('/stop', (req, res) => {
  try {
    emailScheduler.stop();
    res.json({
      success: true,
      message: 'Email scheduler stopped',
      status: emailScheduler.getStatus()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/scheduler/trigger
 * Manually trigger email sending for all subscribed users
 */
router.post('/trigger', async (req, res) => {
  try {
    const result = await emailScheduler.triggerManualSend();
    res.json({
      success: true,
      message: 'Manual email trigger completed',
      ...result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/scheduler/send/:uid
 * Send email to a specific user by UID
 */
router.post('/send/:uid', async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (!uid) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }

    const result = await emailScheduler.sendToUser(uid);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
