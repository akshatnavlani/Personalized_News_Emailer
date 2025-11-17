/**
 * Simple in-memory cache for RSS articles
 * Prevents redundant fetches within a time window
 */
class ArticleCache {
  constructor(ttlMinutes = 15) {
    this.cache = new Map();
    this.ttl = ttlMinutes * 60 * 1000; // Convert to milliseconds
  }

  /**
   * Generate cache key from category and parameters
   * @param {string} category - Category key
   * @param {Object} params - Additional parameters
   * @returns {string} Cache key
   */
  generateKey(category, params = {}) {
    const paramsStr = JSON.stringify(params);
    return `${category}:${paramsStr}`;
  }

  /**
   * Get cached data if valid
   * @param {string} key - Cache key
   * @returns {Object|null} Cached data or null
   */
  get(key) {
    const cached = this.cache.get(key);
    
    if (!cached) {
      return null;
    }

    const now = Date.now();
    const age = now - cached.timestamp;

    // Check if cache entry has expired
    if (age > this.ttl) {
      this.cache.delete(key);
      return null;
    }

    return {
      ...cached.data,
      fromCache: true,
      cacheAge: Math.floor(age / 1000), // Age in seconds
      expiresIn: Math.floor((this.ttl - age) / 1000) // Expires in seconds
    };
  }

  /**
   * Set cache data
   * @param {string} key - Cache key
   * @param {Object} data - Data to cache
   */
  set(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  /**
   * Check if key exists and is valid
   * @param {string} key - Cache key
   * @returns {boolean} True if valid cache exists
   */
  has(key) {
    return this.get(key) !== null;
  }

  /**
   * Clear specific cache entry
   * @param {string} key - Cache key
   */
  delete(key) {
    this.cache.delete(key);
  }

  /**
   * Clear all cache entries
   */
  clear() {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   * @returns {Object} Cache stats
   */
  getStats() {
    const entries = Array.from(this.cache.entries());
    const now = Date.now();
    
    const validEntries = entries.filter(([, value]) => {
      return (now - value.timestamp) <= this.ttl;
    });

    return {
      totalEntries: this.cache.size,
      validEntries: validEntries.length,
      expiredEntries: this.cache.size - validEntries.length,
      ttlMinutes: this.ttl / 60000,
      oldestEntryAge: entries.length > 0 
        ? Math.floor((now - Math.min(...entries.map(([, v]) => v.timestamp))) / 1000)
        : 0
    };
  }

  /**
   * Clean up expired entries
   * @returns {number} Number of entries removed
   */
  cleanup() {
    const now = Date.now();
    let removed = 0;

    for (const [key, value] of this.cache.entries()) {
      if ((now - value.timestamp) > this.ttl) {
        this.cache.delete(key);
        removed++;
      }
    }

    return removed;
  }
}

module.exports = ArticleCache;
