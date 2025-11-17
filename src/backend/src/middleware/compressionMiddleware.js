/**
 * Compression Middleware
 * 
 * Provides response compression using gzip/deflate/brotli to reduce payload size.
 * Configured with:
 * - Level 6 compression (balance between speed and size)
 * - 1KB threshold (don't compress tiny responses)
 * - Smart filtering (skip already compressed content)
 * 
 * SM-20 Checkpoint 2: Backend Performance Optimizations
 */

const compression = require('compression');

/**
 * Configure compression middleware with optimal settings
 * @returns {Function} Express middleware
 */
function createCompressionMiddleware() {
  return compression({
    // Compression level (0-9): 6 is a good balance
    level: 6,
    
    // Only compress responses larger than 1KB
    threshold: 1024,
    
    // Filter function to determine what to compress
    filter: (req, res) => {
      // Don't compress if client explicitly requests no compression
      if (req.headers['x-no-compression']) {
        return false;
      }

      // Don't compress already compressed content
      const contentType = res.getHeader('Content-Type');
      if (contentType) {
        const type = contentType.toString();
        
        // Skip already compressed formats
        if (type.includes('image/') || 
            type.includes('video/') || 
            type.includes('audio/') ||
            type.includes('application/zip') ||
            type.includes('application/gzip') ||
            type.includes('application/x-brotli')) {
          return false;
        }
      }

      // Use compression's default filter for other cases
      return compression.filter(req, res);
    }
  });
}

/**
 * Get compression statistics for monitoring
 * Note: This is a placeholder for future monitoring integration
 */
function getCompressionStats() {
  return {
    enabled: true,
    level: 6,
    threshold: 1024,
    algorithms: ['gzip', 'deflate']
  };
}

module.exports = {
  createCompressionMiddleware,
  getCompressionStats
};
