const express = require('express');
const router = express.Router();
const NewsAggregatorService = require('../services/newsAggregatorService');

const aggregatorService = new NewsAggregatorService();

/**
 * Test the news aggregator service
 * GET /api/aggregator/test
 */
router.get('/test', async (req, res) => {
  try {
    const result = await aggregatorService.testAggregator();
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Fetch articles based on preferences
 * POST /api/aggregator/fetch
 * Body: { categories: ['tech', 'business'], keywords: 'india, market', limit: 10 }
 */
router.post('/fetch', async (req, res) => {
  try {
    const { categories, keywords, limit } = req.body;

    // Validate categories
    if (!categories || !Array.isArray(categories) || categories.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Categories array is required and must not be empty'
      });
    }

    const preferences = {
      categories,
      keywords: keywords || ''
    };

    const articles = await aggregatorService.fetchArticlesForUser(
      preferences,
      limit || 20
    );

    res.json({
      success: true,
      count: articles.length,
      articles
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Get a preview of articles for specific categories
 * GET /api/aggregator/preview?categories=tech,business&limit=5
 */
router.get('/preview', async (req, res) => {
  try {
    const { categories, limit } = req.query;

    if (!categories) {
      return res.status(400).json({
        success: false,
        error: 'Categories query parameter is required (comma-separated)'
      });
    }

    const categoryArray = categories.split(',').map(c => c.trim());
    const articles = await aggregatorService.getPreview(
      categoryArray,
      parseInt(limit) || 5
    );

    res.json({
      success: true,
      count: articles.length,
      articles
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
