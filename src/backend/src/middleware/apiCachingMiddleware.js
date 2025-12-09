/**
 * API Response Caching Middleware
 * 
 * Implements in-memory response caching for GET requests with:
 * - Configurable TTL per endpoint pattern
 * - ETag support for conditional requests
 * - Cache-Control headers
 * - Automatic cache invalidation
 * - Memory management
 * 
 * SM-20 Checkpoint 2: Backend Performance Optimizations
 */

const crypto = require('crypto');

class ApiResponseCache {
  constructor(options = {}) {
    this.cache = new Map();
    this.defaultTTL = options.defaultTTL || 300000; // 5 minutes default
    this.maxCacheSize = options.maxCacheSize || 100; // Max 100 cached responses
    this.enabled = options.enabled !== false;

    // TTL configuration by endpoint pattern
    this.endpointTTLs = options.endpointTTLs || {
      '/api/news': 300000,           // 5 minutes for news
      '/api/rss': 600000,            // 10 minutes for RSS feeds
      '/api/performance/report': 60000,  // 1 minute for performance reports
      '/api/performance/metrics': 60000  // 1 minute for metrics
    };

    // Start cleanup interval
    if (this.enabled) {
      this.cleanupInterval = setInterval(() => this.cleanup(), 60000); // Every minute
      // Don't let the cleanup interval keep the process alive in tests
      if (process.env.NODE_ENV === 'test' && this.cleanupInterval.unref) {
        this.cleanupInterval.unref();
      }
    }
  }

  /**
   * Generate cache key from request
   */
  generateKey(req) {
    const parts = [
      req.method,
      req.originalUrl || req.url,
      JSON.stringify(req.query),
      req.get('Accept') || ''
    ];
    return crypto.createHash('md5').update(parts.join('|')).digest('hex');
  }

  /**
   * Get TTL for a specific endpoint
   */
  getTTL(path) {
    // Check for exact matches first
    if (this.endpointTTLs[path]) {
      return this.endpointTTLs[path];
    }

    // Check for pattern matches
    for (const [pattern, ttl] of Object.entries(this.endpointTTLs)) {
      if (path.startsWith(pattern)) {
        return ttl;
      }
    }

    return this.defaultTTL;
  }

  /**
   * Get cached response
   */
  get(key) {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }

    // Check if expired
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return entry;
  }

  /**
   * Set cached response
   */
  set(key, data, ttl) {
    // Enforce max cache size with LRU eviction
    if (this.cache.size >= this.maxCacheSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }

    this.cache.set(key, {
      data,
      cachedAt: Date.now(),
      expiresAt: Date.now() + ttl,
      hits: 0
    });
  }

  /**
   * Clear cache (optionally by pattern)
   */
  clear(pattern = null) {
    if (!pattern) {
      this.cache.clear();
      return;
    }

    // Clear entries matching pattern
    for (const [key, entry] of this.cache.entries()) {
      if (entry.data.path && entry.data.path.includes(pattern)) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Cleanup expired entries
   */
  cleanup() {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Get cache statistics
   */
  getStats() {
    const now = Date.now();
    let totalHits = 0;
    let expiredCount = 0;

    for (const entry of this.cache.values()) {
      totalHits += entry.hits;
      if (now > entry.expiresAt) {
        expiredCount++;
      }
    }

    return {
      size: this.cache.size,
      maxSize: this.maxCacheSize,
      totalHits,
      expiredCount,
      hitRate: totalHits > 0 ? (totalHits / (totalHits + this.cache.size)) * 100 : 0
    };
  }

  /**
   * Cleanup on shutdown
   */
  destroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.cache.clear();
  }
}

// Singleton instance
const cacheInstance = new ApiResponseCache();

/**
 * Create caching middleware
 * @param {Object} options - Caching options
 * @returns {Function} Express middleware
 */
function createCachingMiddleware(options = {}) {
  const {
    onlyMethods = ['GET'],
    excludePaths = ['/api/performance/page-load', '/api/performance/api-call'],
    // Per-user data: never cache, whatever the request looks like
    privatePaths = ['/api/admin', '/api/user', '/api/filter'],
    useETag = true
  } = options;

  return (req, res, next) => {
    // Only cache specified methods
    if (!onlyMethods.includes(req.method)) {
      return next();
    }

    // This middleware runs before route-level auth and the cache key does
    // not include the caller, so a cached authenticated response would be
    // served to anyone requesting the same URL. Only cache public requests.
    if (req.get('Authorization') || privatePaths.some(path => req.path.startsWith(path))) {
      res.set('Cache-Control', 'private, no-store');
      return next();
    }

    // Skip excluded paths
    if (excludePaths.some(path => req.path.startsWith(path))) {
      return next();
    }

    // Skip if cache is disabled
    if (!cacheInstance.enabled) {
      return next();
    }

    const cacheKey = cacheInstance.generateKey(req);
    const cached = cacheInstance.get(cacheKey);

    if (cached) {
      // Check ETag if provided
      if (useETag && req.get('If-None-Match') === cached.data.etag) {
        res.status(304).end();
        return;
      }

      // Increment hit counter
      cached.hits++;

      // Set cache headers
      res.set('X-Cache', 'HIT');
      res.set('X-Cache-Age', Math.floor((Date.now() - cached.cachedAt) / 1000));
      
      if (useETag && cached.data.etag) {
        res.set('ETag', cached.data.etag);
      }

      // Send cached response
      res.status(cached.data.statusCode)
         .set(cached.data.headers)
         .send(cached.data.body);
      return;
    }

    // Cache miss - intercept response
    res.set('X-Cache', 'MISS');

    const originalSend = res.send;
    const originalJson = res.json;

    const cacheResponse = function(body) {
      // Only cache successful responses
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const ttl = cacheInstance.getTTL(req.path);
        const etag = useETag ? crypto.createHash('md5').update(JSON.stringify(body)).digest('hex') : null;

        cacheInstance.set(cacheKey, {
          path: req.path,
          statusCode: res.statusCode,
          headers: {
            'Content-Type': res.get('Content-Type'),
            'Cache-Control': `public, max-age=${Math.floor(ttl / 1000)}`
          },
          body,
          etag
        }, ttl);

        if (etag) {
          res.set('ETag', etag);
        }
        res.set('Cache-Control', `public, max-age=${Math.floor(ttl / 1000)}`);
      }
    };

    // Override res.send
    res.send = function(body) {
      cacheResponse(body);
      return originalSend.call(this, body);
    };

    // Override res.json
    res.json = function(body) {
      cacheResponse(body);
      return originalJson.call(this, body);
    };

    next();
  };
}

/**
 * Clear cache by pattern
 */
function clearCache(pattern = null) {
  cacheInstance.clear(pattern);
}

/**
 * Get cache statistics
 */
function getCacheStats() {
  return cacheInstance.getStats();
}

module.exports = {
  createCachingMiddleware,
  clearCache,
  getCacheStats,
  cacheInstance
};
