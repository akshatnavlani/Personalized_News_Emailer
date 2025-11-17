/**
 * Article Filtering Routes
 * Protected endpoints for advanced article filtering with RBAC
 */

const express = require('express');
const router = express.Router();
const { body, query, validationResult } = require('express-validator');
const ArticleFilterService = require('../services/articleFilterService');
const { verifyAdmin } = require('../middleware/adminAuth');

// Initialize filter service
const filterService = new ArticleFilterService();

/**
 * Validation middleware for filter requests
 */
const validateFilterRequest = [
  body('articles')
    .isArray()
    .withMessage('Articles must be an array'),
  body('articles.*.title')
    .optional()
    .isString()
    .withMessage('Article title must be a string'),
  body('filters')
    .optional()
    .isObject()
    .withMessage('Filters must be an object'),
  body('filters.keywords')
    .optional()
    .isArray()
    .withMessage('Keywords must be an array'),
  body('filters.dateRange')
    .optional()
    .custom((value) => {
      if (typeof value === 'number' || (typeof value === 'object' && (value.days || (value.start && value.end)))) {
        return true;
      }
      throw new Error('Date range must be a number (days) or object with start/end dates');
    }),
  body('filters.sources')
    .optional()
    .isObject()
    .withMessage('Sources must be an object with include/exclude arrays'),
  body('filters.qualityThreshold')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Quality threshold must be between 0 and 100'),
  body('filters.limit')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Limit must be a positive integer'),
  body('filters.sortBy')
    .optional()
    .isIn(['recency', 'relevance', 'quality'])
    .withMessage('Sort by must be one of: recency, relevance, quality')
];

/**
 * Handle validation errors
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

/**
 * POST /api/filter/articles
 * Apply filters to a set of articles
 * Requires admin authentication
 * 
 * Request Body:
 * {
 *   articles: Array<Article>,
 *   filters: {
 *     keywords?: string[],
 *     dateRange?: number | { days?: number, start?: string, end?: string },
 *     sources?: { include?: string[], exclude?: string[] },
 *     qualityThreshold?: number,
 *     removeDuplicates?: boolean,
 *     limit?: number,
 *     sortBy?: 'recency' | 'relevance' | 'quality'
 *   }
 * }
 * 
 * Response:
 * {
 *   success: boolean,
 *   data: {
 *     articles: Article[],
 *     total: number,
 *     stats: FilterStats
 *   }
 * }
 */
router.post(
  '/articles',
  verifyAdmin,
  validateFilterRequest,
  handleValidationErrors,
  async (req, res) => {
    try {
      const { articles, filters = {} } = req.body;

      // Apply filters
      const filtered = filterService.applyFilters(articles, filters);

      res.json({
        success: true,
        data: {
          articles: filtered,
          total: filtered.length,
          stats: filterService.getStats(),
          appliedFilters: filters
        }
      });
    } catch (error) {
      console.error('Error in POST /api/filter/articles:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to filter articles',
        error: error.message
      });
    }
  }
);

/**
 * GET /api/filter/preview
 * Preview filtered results without saving
 * Returns first 5 articles that match filters
 * Requires admin authentication
 * 
 * Query Parameters:
 * - keywords: comma-separated list of keywords
 * - dateRange: number of days to look back
 * - sources: comma-separated list of sources to include
 * - limit: number of preview results (default: 5, max: 20)
 * 
 * Response:
 * {
 *   success: boolean,
 *   data: {
 *     preview: Article[],
 *     totalCount: number,
 *     appliedFilters: object
 *   }
 * }
 */
router.get(
  '/preview',
  verifyAdmin,
  [
    query('keywords').optional().isString(),
    query('dateRange').optional().isInt({ min: 1 }),
    query('sources').optional().isString(),
    query('limit').optional().isInt({ min: 1, max: 20 })
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { keywords, dateRange, sources, limit = 5 } = req.query;

      // Build filters object
      const filters = {
        keywords: keywords ? keywords.split(',').map(k => k.trim()) : undefined,
        dateRange: dateRange ? parseInt(dateRange) : undefined,
        sources: sources ? {
          include: sources.split(',').map(s => s.trim())
        } : undefined,
        limit: parseInt(limit)
      };

      // Get sample articles (in production, this would fetch from RSS)
      // For preview, we'll use a mock set or require articles in body
      const sampleArticles = req.body.articles || [];

      // Apply filters
      const filtered = filterService.applyFilters(sampleArticles, filters);
      const preview = filtered.slice(0, parseInt(limit));

      res.json({
        success: true,
        data: {
          preview,
          totalCount: filtered.length,
          appliedFilters: filters,
          previewSize: preview.length
        }
      });
    } catch (error) {
      console.error('Error in GET /api/filter/preview:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate preview',
        error: error.message
      });
    }
  }
);

/**
 * GET /api/filter/stats
 * Get current filtering statistics
 * Admin only endpoint
 * 
 * Response:
 * {
 *   success: boolean,
 *   data: {
 *     totalProcessed: number,
 *     totalFiltered: number,
 *     duplicatesRemoved: number,
 *     averageQualityScore: number,
 *     filterRate: string
 *   }
 * }
 */
router.get(
  '/stats',
  verifyAdmin,
  async (req, res) => {
    try {
      const stats = filterService.getStats();

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Error in GET /api/filter/stats:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get statistics',
        error: error.message
      });
    }
  }
);

/**
 * POST /api/filter/reset-stats
 * Reset filtering statistics
 * Admin only endpoint
 * 
 * Response:
 * {
 *   success: boolean,
 *   message: string
 * }
 */
router.post(
  '/reset-stats',
  verifyAdmin,
  async (req, res) => {
    try {
      filterService.resetStats();

      res.json({
        success: true,
        message: 'Filtering statistics reset successfully'
      });
    } catch (error) {
      console.error('Error in POST /api/filter/reset-stats:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to reset statistics',
        error: error.message
      });
    }
  }
);

/**
 * POST /api/filter/validate
 * Validate filter configuration without applying
 * Admin only endpoint
 * 
 * Request Body:
 * {
 *   filters: FilterOptions
 * }
 * 
 * Response:
 * {
 *   success: boolean,
 *   valid: boolean,
 *   errors?: string[]
 * }
 */
router.post(
  '/validate',
  verifyAdmin,
  [
    body('filters').isObject().withMessage('Filters must be an object')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { filters } = req.body;
      const errors = [];

      // Validate filter structure
      if (filters.keywords && !Array.isArray(filters.keywords)) {
        errors.push('Keywords must be an array');
      }

      if (filters.dateRange) {
        if (typeof filters.dateRange !== 'number' && typeof filters.dateRange !== 'object') {
          errors.push('Date range must be a number or object');
        } else if (typeof filters.dateRange === 'object') {
          if (!filters.dateRange.days && !(filters.dateRange.start && filters.dateRange.end)) {
            errors.push('Date range object must have either days or start/end');
          }
        }
      }

      if (filters.sources && typeof filters.sources !== 'object') {
        errors.push('Sources must be an object with include/exclude arrays');
      }

      if (filters.qualityThreshold !== undefined) {
        if (typeof filters.qualityThreshold !== 'number' || 
            filters.qualityThreshold < 0 || 
            filters.qualityThreshold > 100) {
          errors.push('Quality threshold must be a number between 0 and 100');
        }
      }

      if (filters.limit !== undefined) {
        if (!Number.isInteger(filters.limit) || filters.limit < 1) {
          errors.push('Limit must be a positive integer');
        }
      }

      if (filters.sortBy && !['recency', 'relevance', 'quality'].includes(filters.sortBy)) {
        errors.push('Sort by must be one of: recency, relevance, quality');
      }

      res.json({
        success: true,
        valid: errors.length === 0,
        errors: errors.length > 0 ? errors : undefined
      });
    } catch (error) {
      console.error('Error in POST /api/filter/validate:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to validate filters',
        error: error.message
      });
    }
  }
);

module.exports = router;
