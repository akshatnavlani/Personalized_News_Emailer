const express = require('express');
const router = express.Router();
const emailService = require('../services/emailService');
const NewsAggregatorService = require('../services/newsAggregatorService');
const { verifyAdmin } = require('../middleware/adminAuth');

const aggregatorService = new NewsAggregatorService();

// These endpoints send mail to any address in the request body, so only
// admins may call them (scheduled digests call emailService directly).
router.use(verifyAdmin);

/**
 * POST /api/email/test
 * Send a test email
 */
router.post('/test', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Email address is required'
      });
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email address format'
      });
    }
    
    const result = await emailService.sendTestEmail(email);
    
    res.status(200).json({
      success: true,
      message: 'Test email sent successfully',
      data: result
    });
  } catch (error) {
    console.error('Error in POST /api/email/test:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to send test email'
    });
  }
});

/**
 * GET /api/email/verify
 * Verify email service connection
 */
router.get('/verify', async (req, res) => {
  try {
    const isConnected = await emailService.verifyConnection();
    
    if (isConnected) {
      res.status(200).json({
        success: true,
        message: 'Email service is connected and ready',
        config: {
          service: process.env.EMAIL_SERVICE || 'gmail',
          from: process.env.FROM_EMAIL || process.env.EMAIL_USER,
          configured: !!(process.env.EMAIL_USER && process.env.EMAIL_PASSWORD)
        }
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Email service is not properly configured'
      });
    }
  } catch (error) {
    console.error('Error in GET /api/email/verify:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to verify email service'
    });
  }
});

/**
 * POST /api/email/welcome
 * Send welcome email
 */
router.post('/welcome', async (req, res) => {
  try {
    const { user } = req.body;
    
    if (!user || !user.email) {
      return res.status(400).json({
        success: false,
        error: 'User object with email is required'
      });
    }
    
    const result = await emailService.sendWelcomeEmail(user);
    
    res.status(200).json({
      success: true,
      message: 'Welcome email sent successfully',
      data: result
    });
  } catch (error) {
    console.error('Error in POST /api/email/welcome:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to send welcome email'
    });
  }
});

/**
 * POST /api/email/digest
 * Send news digest email with aggregated articles
 * Body: { 
 *   email: 'user@example.com',
 *   userName: 'John',
 *   preferences: { categories: ['tech', 'business'], keywords: 'india' }
 * }
 */
router.post('/digest', async (req, res) => {
  try {
    const { email, userName, preferences } = req.body;
    
    // Validate required fields
    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Email address is required'
      });
    }
    
    if (!preferences || !preferences.categories || preferences.categories.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Preferences with at least one category is required'
      });
    }
    
    console.log(`📧 Generating news digest for ${email}...`);
    
    // Fetch articles based on preferences
    const articles = await aggregatorService.fetchArticlesForUser(preferences, 15);
    
    if (articles.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No articles found for the given preferences',
        articleCount: 0
      });
    }
    
    // Create user object for email
    const user = {
      email,
      displayName: userName || 'News Reader'
    };
    
    // Send news digest email
    const result = await emailService.sendNewsDigest(user, articles, preferences);
    
    res.status(200).json({
      success: true,
      message: 'News digest sent successfully',
      articleCount: articles.length,
      data: result
    });
  } catch (error) {
    console.error('Error in POST /api/email/digest:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to send news digest'
    });
  }
});

module.exports = router;
