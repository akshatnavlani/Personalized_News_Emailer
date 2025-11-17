const express = require('express');
const RSSService = require('../services/rssService');
const NewsSourceService = require('../services/newsSourceService');
const ArticleCache = require('../services/articleCache');

const router = express.Router();

// Initialize services
const rssService = new RSSService();
const newsSourceService = new NewsSourceService();
const articleCache = new ArticleCache(15); // 15 minute cache

/**
 * GET /api/news/categories
 * Get list of all available news categories from Firestore
 */
router.get('/categories', async (req, res) => {
  try {
    const categories = await newsSourceService.getCategories();
    
    res.json({
      success: true,
      categories: categories,
      count: categories.length
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch categories'
    });
  }
});

/**
 * GET /api/news/latest
 * Get latest articles from all categories
 * Query params: limit (articles per category, default: 5)
 */
router.get('/latest', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    
    // Check cache
    const cacheKey = articleCache.generateKey('all', { limit });
    const cached = articleCache.get(cacheKey);
    
    if (cached) {
      return res.json(cached);
    }

    // Fetch all enabled sources from Firestore
    const sources = await newsSourceService.getAllSources({ enabledOnly: true });

    console.log(`📡 Found ${sources.length} enabled sources for /latest endpoint`);

    // If no sources in Firestore, return helpful error
    if (!sources || sources.length === 0) {
      console.error('❌ No enabled sources found in Firestore. Run migration script to seed sources.');
      return res.status(503).json({
        success: false,
        error: 'No news sources available. Please contact administrator to configure news sources.',
        hint: 'Run: node src/scripts/migrateRSSFeeds.js'
      });
    }

    // Fetch from RSS
    const result = await rssService.fetchAllCategories(sources, limit);

    if (!result.success) {
      console.error('❌ RSS fetch failed:', result.error || 'Unknown error');
      return res.status(500).json({
        success: false,
        error: result.error || 'Failed to fetch articles',
        details: result.errors
      });
    }

    // Normalize shape for frontend compatibility: expose `categories` as map of category -> articles[]
    if (result.results && !result.categories) {
      const categoriesObj = {};
      for (const [cat, catResult] of Object.entries(result.results)) {
        categoriesObj[cat] = Array.isArray(catResult.articles) ? catResult.articles : [];
      }
      result.categories = categoriesObj;
    }

    // Cache the result
    articleCache.set(cacheKey, result);

    res.json(result);
  } catch (error) {
    console.error('Error fetching latest news:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * GET /api/news/:category
 * Get articles from a specific category
 * Query params: limit (default: 10), source ('db', 'rss', or 'auto' - default: 'auto')
 */
/**
 * GET /api/news/multiple/fetch
 * Get articles from multiple categories
 * Query params: categories (comma-separated), limit (per category, default: 5)
 */
router.get('/multiple/fetch', async (req, res) => {
  try {
    const categoriesParam = req.query.categories;
    const limit = parseInt(req.query.limit) || 5;

    if (!categoriesParam) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameter: categories',
        example: '/api/news/multiple/fetch?categories=business,sports,technology'
      });
    }

    const categories = categoriesParam.split(',').map(c => c.trim());

    // Get valid categories from Firestore
    const validCategories = await newsSourceService.getCategories();
    
    // Validate all categories
    const invalidCategories = categories.filter(c => !validCategories.includes(c));
    if (invalidCategories.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Invalid categories: ${invalidCategories.join(', ')}`,
        availableCategories: validCategories
      });
    }

    // Check cache
    const cacheKey = articleCache.generateKey('multiple', { categories: categories.sort(), limit });
    const cached = articleCache.get(cacheKey);
    
    if (cached) {
      return res.json(cached);
    }

    // Fetch all enabled sources from Firestore
    const sources = await newsSourceService.getAllSources({ enabledOnly: true });

    console.log(`📡 Found ${sources.length} enabled sources for /multiple/fetch endpoint`);

    // If no sources in Firestore, return helpful error
    if (!sources || sources.length === 0) {
      console.error('❌ No enabled sources found in Firestore. Run migration script to seed sources.');
      return res.status(503).json({
        success: false,
        error: 'No news sources available. Please contact administrator to configure news sources.',
        hint: 'Run: node src/scripts/migrateRSSFeeds.js'
      });
    }

    // Fetch from RSS
    const result = await rssService.fetchMultipleCategories(categories, sources, limit);

    if (!result.success) {
      console.error('❌ RSS fetch failed:', result.error || 'Unknown error');
      return res.status(500).json({
        success: false,
        error: result.error || 'Failed to fetch articles',
        details: result.errors
      });
    }

    // Normalize shape for frontend compatibility: expose `categories` as map of category -> articles[]
    if (result.results && !result.categories) {
      const categoriesObj = {};
      for (const [cat, catResult] of Object.entries(result.results)) {
        categoriesObj[cat] = Array.isArray(catResult.articles) ? catResult.articles : [];
      }
      result.categories = categoriesObj;
    }

    // Cache the result
    articleCache.set(cacheKey, result);

    res.json(result);
  } catch (error) {
    console.error('Error fetching multiple categories:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * GET /api/news/cache/stats
 * Get cache statistics
 */
router.get('/cache/stats', (req, res) => {
  try {
    const stats = articleCache.getStats();
    res.json({
      success: true,
      cache: stats
    });
  } catch (error) {
    console.error('Error fetching cache stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch cache stats'
    });
  }
});

/**
 * POST /api/news/cache/clear
 * Clear the article cache (admin/testing endpoint)
 */
router.post('/cache/clear', (req, res) => {
  try {
    articleCache.clear();
    res.json({
      success: true,
      message: 'Cache cleared successfully'
    });
  } catch (error) {
    console.error('Error clearing cache:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to clear cache'
    });
  }
});

/**
 * GET /api/news/:category
 * Get articles from a specific category
 * Query params: limit (default: 10)
 * NOTE: This route MUST be defined last since it uses a wildcard parameter
 */
router.get('/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const limit = parseInt(req.query.limit) || 10;

    // Get valid categories from Firestore
    const validCategories = await newsSourceService.getCategories();

    // Validate category
    if (!validCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        error: `Invalid category: ${category}`,
        availableCategories: validCategories
      });
    }

    // Check cache
    const cacheKey = articleCache.generateKey(category, { limit });
    const cached = articleCache.get(cacheKey);
    
    if (cached) {
      return res.json({ ...cached, fromCache: true });
    }

    // Fetch all enabled sources from Firestore
    const sources = await newsSourceService.getAllSources({ enabledOnly: true });

    // Fetch from RSS
    const result = await rssService.fetchArticlesByCategory(category, limit, sources);

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: result.error
      });
    }

    result.source = 'rss';
    
    // Cache the result
    articleCache.set(cacheKey, result);

    res.json(result);
  } catch (error) {
    console.error('Error fetching category news:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

module.exports = router;
