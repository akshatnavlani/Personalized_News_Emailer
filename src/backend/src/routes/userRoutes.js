const express = require('express');
const router = express.Router();
const preferencesService = require('../services/preferencesService');
const { requireOwner } = require('../middleware/userAuth');
const emailService = require('../services/emailService');
const NewsAggregatorService = require('../services/newsAggregatorService');

const aggregatorService = new NewsAggregatorService();

/**
 * GET /api/user/categories
 * Get available news categories
 */
router.get('/categories', (req, res) => {
  try {
    const categories = preferencesService.getValidCategories();
    
    res.status(200).json({
      success: true,
      data: categories,
      count: categories.length
    });
  } catch (error) {
    console.error('Error in GET /api/user/categories:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch categories'
    });
  }
});

/**
 * GET /api/user/preferences/:uid
 * Get user email preferences
 */
router.get('/preferences/:uid', requireOwner, async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (!uid) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }
    
    const preferences = await preferencesService.getUserPreferences(uid);
    
    if (!preferences) {
      return res.status(404).json({
        success: false,
        error: 'User preferences not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: preferences
    });
  } catch (error) {
    console.error('Error in GET /api/user/preferences/:uid:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch user preferences'
    });
  }
});

/**
 * PUT /api/user/preferences/:uid
 * Create or update user email preferences
 */
router.put('/preferences/:uid', requireOwner, async (req, res) => {
  try {
    const { uid } = req.params;
    const preferences = req.body;
    
    if (!uid) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }
    
    if (!preferences || typeof preferences !== 'object') {
      return res.status(400).json({
        success: false,
        error: 'Preferences object is required'
      });
    }
    
    const savedPreferences = await preferencesService.saveUserPreferences(uid, preferences);
    
    res.status(200).json({
      success: true,
      message: 'Preferences saved successfully',
      data: savedPreferences
    });
  } catch (error) {
    console.error('Error in PUT /api/user/preferences/:uid:', error);
    
    // Return 400 for validation errors
    if (error.statusCode === 400) {
      return res.status(400).json({
        success: false,
        error: error.message
      });
    }
    
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to save user preferences'
    });
  }
});

/**
 * PATCH /api/user/preferences/:uid
 * Partially update user email preferences
 */
router.patch('/preferences/:uid', requireOwner, async (req, res) => {
  try {
    const { uid } = req.params;
    const updates = req.body;
    
    if (!uid) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }
    
    if (!updates || typeof updates !== 'object') {
      return res.status(400).json({
        success: false,
        error: 'Update object is required'
      });
    }
    
    const updatedPreferences = await preferencesService.updateUserPreferences(uid, updates);
    
    res.status(200).json({
      success: true,
      message: 'Preferences updated successfully',
      data: updatedPreferences
    });
  } catch (error) {
    console.error('Error in PATCH /api/user/preferences/:uid:', error);
    
    // Return 404 if preferences not found
    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        error: error.message
      });
    }
    
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to update user preferences'
    });
  }
});

/**
 * POST /api/user/subscribe/:uid
 * Subscribe user to email service
 */
router.post('/subscribe/:uid', requireOwner, async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (!uid) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }
    
    const updatedPreferences = await preferencesService.subscribeUser(uid);
    
    res.status(200).json({
      success: true,
      message: 'Successfully subscribed to email service',
      data: updatedPreferences
    });
  } catch (error) {
    console.error('Error in POST /api/user/subscribe/:uid:', error);
    
    // Return 404 if user preferences not found
    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        error: 'User preferences not found. Please set up your preferences first.'
      });
    }
    
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to subscribe user'
    });
  }
});

/**
 * GET /api/user/unsubscribe/:uid
 * One-click unsubscribe from email link (redirects to frontend with status)
 */
router.get('/unsubscribe/:uid', async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (!uid) {
      // Redirect to frontend with error
      return res.redirect(`${process.env.FRONTEND_URL}/unsubscribe?status=error&message=Invalid+unsubscribe+link`);
    }
    
    // Get user info before unsubscribing
    const preferences = await preferencesService.getUserPreferences(uid);
    
    if (!preferences) {
      return res.redirect(`${process.env.FRONTEND_URL}/unsubscribe?status=error&message=User+not+found`);
    }
    
    // Unsubscribe the user
    await preferencesService.unsubscribeUser(uid);
    
    // Send confirmation email (don't wait for it)
    const emailService = require('../services/emailService');
    emailService.sendUnsubscribeConfirmation({
      uid,
      email: preferences.email || 'user@example.com',
      displayName: preferences.displayName || 'User'
    }).catch(err => console.error('Failed to send unsubscribe confirmation email:', err));
    
    // Redirect to frontend with success
    res.redirect(`${process.env.FRONTEND_URL}/unsubscribe?status=success&email=${encodeURIComponent(preferences.email || '')}`);
  } catch (error) {
    console.error('Error in GET /api/user/unsubscribe/:uid:', error);
    
    // Redirect to frontend with error
    res.redirect(`${process.env.FRONTEND_URL}/unsubscribe?status=error&message=Failed+to+unsubscribe`);
  }
});

/**
 * DELETE /api/user/unsubscribe/:uid
 * Unsubscribe user from email service (API endpoint)
 */
router.delete('/unsubscribe/:uid', async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (!uid) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }
    
    const updatedPreferences = await preferencesService.unsubscribeUser(uid);
    
    res.status(200).json({
      success: true,
      message: 'Successfully unsubscribed from email service',
      data: updatedPreferences
    });
  } catch (error) {
    console.error('Error in DELETE /api/user/unsubscribe/:uid:', error);
    
    // Return 404 if user preferences not found
    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        error: 'User preferences not found'
      });
    }
    
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to unsubscribe user'
    });
  }
});

/**
 * POST /api/user/preferences/:uid/pause
 * Pause user subscription (temporarily stop emails)
 */
router.post('/preferences/:uid/pause', requireOwner, async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (!uid) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }
    
    const updatedPreferences = await preferencesService.pauseSubscription(uid);
    
    res.status(200).json({
      success: true,
      message: 'Subscription paused successfully. You will not receive emails until you resume.',
      data: updatedPreferences
    });
  } catch (error) {
    console.error('Error in POST /api/user/preferences/:uid/pause:', error);
    
    // Return 404 if user preferences not found
    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        error: 'User preferences not found. Please set up your preferences first.'
      });
    }
    
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to pause subscription'
    });
  }
});

/**
 * POST /api/user/preferences/:uid/resume
 * Resume user subscription (restart emails)
 */
router.post('/preferences/:uid/resume', requireOwner, async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (!uid) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }
    
    const updatedPreferences = await preferencesService.resumeSubscription(uid);
    
    res.status(200).json({
      success: true,
      message: 'Subscription resumed successfully. You will receive emails as per your schedule.',
      data: updatedPreferences
    });
  } catch (error) {
    console.error('Error in POST /api/user/preferences/:uid/resume:', error);
    
    // Return 404 if user preferences not found
    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        error: 'User preferences not found. Please set up your preferences first.'
      });
    }
    
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to resume subscription'
    });
  }
});

/**
 * DELETE /api/user/preferences/:uid
 * Delete user preferences
 */
router.delete('/preferences/:uid', requireOwner, async (req, res) => {
  try {
    const { uid } = req.params;
    
    if (!uid) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }
    
    await preferencesService.deleteUserPreferences(uid);
    
    res.status(200).json({
      success: true,
      message: 'Preferences deleted successfully'
    });
  } catch (error) {
    console.error('Error in DELETE /api/user/preferences/:uid:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to delete user preferences'
    });
  }
});

/**
 * GET /api/user/statistics
 * Get user statistics (admin only - add auth middleware in production)
 */
router.get('/statistics', async (req, res) => {
  try {
    const statistics = await preferencesService.getUserStatistics();
    
    res.status(200).json({
      success: true,
      data: statistics
    });
  } catch (error) {
    console.error('Error in GET /api/user/statistics:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch user statistics'
    });
  }
});

/**
 * GET /api/user/digest-preview/:uid
 * Render the user's next digest email (same Handlebars template and article
 * pipeline as the scheduler) without sending it. Owner-only.
 */
router.get('/digest-preview/:uid', requireOwner, async (req, res) => {
  try {
    const { uid } = req.params;
    const saved = await preferencesService.getUserPreferences(uid);
    const preferences = saved && Array.isArray(saved.categories) && saved.categories.length > 0
      ? saved
      : { categories: ['india', 'world', 'technology'], frequency: 'daily', keywords: [] };

    const limit = Math.min(Number(preferences.articleCount) || 10, 10);
    const articles = await aggregatorService.fetchArticlesForUser(preferences, limit);

    const user = {
      uid,
      email: req.user.email || saved?.email || 'reader@example.com',
      displayName: req.user.name || saved?.displayName
    };
    const { subject, html } = await emailService.renderDigestPreview(user, articles, preferences);

    res.status(200).json({
      success: true,
      data: {
        subject,
        html,
        articleCount: articles.length,
        categories: preferences.categories,
        usingDefaults: !saved
      }
    });
  } catch (error) {
    console.error('Error in GET /api/user/digest-preview/:uid:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to build digest preview'
    });
  }
});

module.exports = router;
