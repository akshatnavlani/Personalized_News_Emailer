/**
 * Performance Tracking Middleware
 * 
 * Automatically tracks API response times for all routes.
 * Integrates with PerformanceTestingService to record:
 * - Endpoint paths
 * - HTTP methods
 * - Response times
 * - Status codes
 * - Cache hit/miss
 * 
 * SM-20 Checkpoint 2: Backend Performance Optimizations
 */

const performanceTestingService = require('../services/performanceTestingService');

/**
 * Create performance tracking middleware
 * @param {Object} options - Configuration options
 * @param {boolean} options.enabled - Enable/disable tracking (default: true in production)
 * @param {Array<string>} options.excludePaths - Paths to exclude from tracking
 * @param {boolean} options.trackOnlySlowRequests - Only track requests over threshold
 * @param {number} options.slowRequestThreshold - Threshold in ms (default: 500)
 * @returns {Function} Express middleware
 */
function createPerformanceTrackingMiddleware(options = {}) {
  const {
    enabled = process.env.NODE_ENV === 'production',
    excludePaths = ['/health', '/favicon.ico'],
    trackOnlySlowRequests = false,
    slowRequestThreshold = 500
  } = options;

  return (req, res, next) => {
    // Skip if disabled or path is excluded
    if (!enabled || excludePaths.includes(req.path)) {
      return next();
    }

    const startTime = Date.now();

    // Capture the original res.end
    const originalEnd = res.end;

    // Override res.end to track when response is sent
    res.end = function(...args) {
      const responseTime = Date.now() - startTime;

      // Only track if above threshold (if enabled)
      if (!trackOnlySlowRequests || responseTime >= slowRequestThreshold) {
        // Determine if response was cached
        const cached = res.getHeader('X-Cache') === 'HIT' || 
                      res.getHeader('X-From-Cache') === 'true';

        // Record the API call metrics
        try {
          performanceTestingService.recordApiCall({
            endpoint: `${req.method} ${req.path}`,
            method: req.method,
            responseTime,
            statusCode: res.statusCode,
            cached
          });
        } catch (error) {
          // Silent fail - don't let tracking errors affect the response
          console.warn('Failed to record API performance:', error.message);
        }
      }

      // Call the original res.end
      return originalEnd.apply(this, args);
    };

    next();
  };
}

/**
 * Get performance tracking configuration
 */
function getTrackingConfig() {
  return {
    enabled: process.env.PERFORMANCE_TRACKING !== 'false',
    excludedPaths: ['/health', '/favicon.ico'],
    slowRequestThreshold: 500
  };
}

module.exports = {
  createPerformanceTrackingMiddleware,
  getTrackingConfig
};
