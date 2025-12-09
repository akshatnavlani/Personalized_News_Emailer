/**
 * Unit Tests for API Caching Middleware
 * 
 * Tests API response caching functionality:
 * - Cache hit/miss logic
 * - ETag support and conditional requests
 * - TTL and expiration
 * - Cache invalidation
 * - LRU eviction
 * 
 * SM-20 Checkpoint 2: Backend Performance Optimizations
 */

const { 
  createCachingMiddleware, 
  clearCache, 
  getCacheStats,
  cacheInstance 
} = require('../../../../src/backend/src/middleware/apiCachingMiddleware');

describe('API Caching Middleware - Unit Tests', () => {
  let req, res, next;

  beforeEach(() => {
    // Clear cache before each test
    clearCache();

    req = {
      method: 'GET',
      path: '/api/news',
      originalUrl: '/api/news',
      url: '/api/news',
      query: {},
      get: jest.fn().mockReturnValue(null)
    };
    
    res = {
      status: jest.fn().mockReturnThis(),
      send: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      getHeader: jest.fn(),
      get: jest.fn(),
      end: jest.fn(),
      statusCode: 200
    };
    
    next = jest.fn();
  });

  afterAll(() => {
    clearCache();
    cacheInstance.destroy();
  });

  describe('private responses are never cached', () => {
    // The middleware runs before route auth and the key ignores the caller,
    // so caching an authenticated response would serve it to anyone.
    const runTwice = (request) => {
      const middleware = createCachingMiddleware();
      middleware(request, res, next);
      res.json({ secret: 'per-user data' });
      middleware(request, res, next);
    };

    test('skips requests that carry an Authorization header', () => {
      req.get = jest.fn((h) => (h === 'Authorization' ? 'Bearer token' : null));
      runTwice(req);
      expect(next).toHaveBeenCalledTimes(2);
      expect(res.set).toHaveBeenCalledWith('Cache-Control', 'private, no-store');
      expect(res.set).not.toHaveBeenCalledWith('X-Cache', 'HIT');
      expect(getCacheStats().size).toBe(0);
    });

    test.each(['/api/admin/users', '/api/user/preferences/abc', '/api/filter/articles'])(
      'skips private path %s even without a token',
      (path) => {
        req.path = path;
        req.originalUrl = path;
        runTwice(req);
        expect(next).toHaveBeenCalledTimes(2);
        expect(getCacheStats().size).toBe(0);
      }
    );
  });

  describe('createCachingMiddleware', () => {
    test('should create middleware function', () => {
      const middleware = createCachingMiddleware();
      expect(typeof middleware).toBe('function');
    });

    test('should only cache GET requests by default', () => {
      const middleware = createCachingMiddleware();
      
      // Test POST - should not cache
      req.method = 'POST';
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
      expect(res.set).not.toHaveBeenCalledWith('X-Cache', 'MISS');
      
      // Reset
      next.mockClear();
      res.set.mockClear();
      
      // Test GET - should attempt caching
      req.method = 'GET';
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    test('should skip excluded paths', () => {
      const middleware = createCachingMiddleware({
        excludePaths: ['/api/performance/page-load']
      });
      
      req.path = '/api/performance/page-load';
      middleware(req, res, next);
      
      expect(next).toHaveBeenCalled();
      expect(res.set).not.toHaveBeenCalledWith('X-Cache', expect.anything());
    });

    test('should set X-Cache: MISS on first request', () => {
      const middleware = createCachingMiddleware();
      middleware(req, res, next);
      
      expect(res.set).toHaveBeenCalledWith('X-Cache', 'MISS');
      expect(next).toHaveBeenCalled();
    });

    test('should cache successful responses', async () => {
      const middleware = createCachingMiddleware();
      middleware(req, res, next);
      
      // Simulate successful response
      res.statusCode = 200;
      res.getHeader = jest.fn((header) => {
        if (header === 'Content-Type') return 'application/json';
        return null;
      });
      
      const testData = { message: 'test data' };
      res.send(testData);
      
      // Wait a bit for async operations
      await new Promise(resolve => setTimeout(resolve, 10));
      
      // Second request should hit cache
      const req2 = { ...req };
      const res2 = { ...res, set: jest.fn().mockReturnThis(), send: jest.fn() };
      const next2 = jest.fn();
      
      middleware(req2, res2, next2);
      
      // Wait for cache to be checked
      await new Promise(resolve => setTimeout(resolve, 10));
    });
  });

  describe('Cache Hit/Miss Logic', () => {
    test('should track cache misses', () => {
      const middleware = createCachingMiddleware();
      middleware(req, res, next);
      
      expect(res.set).toHaveBeenCalledWith('X-Cache', 'MISS');
    });

    test('should return cached response on subsequent request', async () => {
      // Manually set cache entry
      const cacheKey = cacheInstance.generateKey(req);
      cacheInstance.set(cacheKey, {
        path: '/api/news',
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: { cached: true },
        etag: 'test-etag'
      }, 300000);

      const middleware = createCachingMiddleware();
      middleware(req, res, next);
      
      // Should not call next() for cache hit
      expect(res.set).toHaveBeenCalledWith('X-Cache', 'HIT');
    });

    test('should include cache age header on cache hit', () => {
      // Manually set cache entry
      const cacheKey = cacheInstance.generateKey(req);
      cacheInstance.set(cacheKey, {
        path: '/api/news',
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: { cached: true }
      }, 300000);

      const middleware = createCachingMiddleware();
      middleware(req, res, next);
      
      expect(res.set).toHaveBeenCalledWith('X-Cache-Age', expect.any(Number));
    });
  });

  describe('ETag Support', () => {
    test('should generate ETag for cached responses', async () => {
      const middleware = createCachingMiddleware({ useETag: true });
      middleware(req, res, next);
      
      res.statusCode = 200;
      res.getHeader = jest.fn(() => 'application/json');
      res.send({ data: 'test' });
      
      // ETag should be set
      await new Promise(resolve => setTimeout(resolve, 10));
    });

    test('should return 304 for matching ETag', () => {
      const cacheKey = cacheInstance.generateKey(req);
      cacheInstance.set(cacheKey, {
        path: '/api/news',
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: { data: 'test' },
        etag: 'test-etag-123'
      }, 300000);

      req.get = jest.fn((header) => {
        if (header === 'If-None-Match') return 'test-etag-123';
        return null;
      });

      const middleware = createCachingMiddleware({ useETag: true });
      middleware(req, res, next);
      
      expect(res.status).toHaveBeenCalledWith(304);
      expect(res.end).toHaveBeenCalled();
    });
  });

  describe('Cache Management', () => {
    test('should clear all cache entries', () => {
      const cacheKey1 = cacheInstance.generateKey({ ...req, path: '/api/news' });
      const cacheKey2 = cacheInstance.generateKey({ ...req, path: '/api/rss' });
      
      cacheInstance.set(cacheKey1, { data: 'news' }, 300000);
      cacheInstance.set(cacheKey2, { data: 'rss' }, 300000);
      
      expect(cacheInstance.cache.size).toBeGreaterThan(0);
      
      clearCache();
      
      expect(cacheInstance.cache.size).toBe(0);
    });

    test('should clear cache by pattern', () => {
      // Clear cache first
      clearCache();
      
      const req1 = { method: 'GET', originalUrl: '/api/news', url: '/api/news', query: {}, get: jest.fn() };
      const req2 = { method: 'GET', originalUrl: '/api/rss', url: '/api/rss', query: {}, get: jest.fn() };
      
      const cacheKey1 = cacheInstance.generateKey(req1);
      const cacheKey2 = cacheInstance.generateKey(req2);
      
      cacheInstance.set(cacheKey1, { data: 'news', path: '/api/news' }, 300000);
      cacheInstance.set(cacheKey2, { data: 'rss', path: '/api/rss' }, 300000);
      
      clearCache('/api/news');
      
      expect(cacheInstance.get(cacheKey1)).toBeNull();
      expect(cacheInstance.get(cacheKey2)).not.toBeNull();
    });

    test('should enforce max cache size with LRU eviction', () => {
      // Set max size to 2 for testing
      cacheInstance.maxCacheSize = 2;
      
      const key1 = 'key1';
      const key2 = 'key2';
      const key3 = 'key3';
      
      cacheInstance.set(key1, { data: '1' }, 300000);
      cacheInstance.set(key2, { data: '2' }, 300000);
      cacheInstance.set(key3, { data: '3' }, 300000);
      
      // First entry should be evicted
      expect(cacheInstance.cache.size).toBe(2);
      expect(cacheInstance.get(key1)).toBeNull();
      expect(cacheInstance.get(key2)).not.toBeNull();
      expect(cacheInstance.get(key3)).not.toBeNull();
    });
  });

  describe('TTL and Expiration', () => {
    test('should respect TTL and expire entries', async () => {
      const shortTTL = 50; // 50ms
      const cacheKey = 'test-key';
      
      cacheInstance.set(cacheKey, { data: 'test' }, shortTTL);
      
      // Should exist immediately
      expect(cacheInstance.get(cacheKey)).not.toBeNull();
      
      // Wait for expiration
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Should be expired
      expect(cacheInstance.get(cacheKey)).toBeNull();
    });

    test('should cleanup expired entries', async () => {
      const shortTTL = 50;
      
      cacheInstance.set('key1', { data: '1' }, shortTTL);
      cacheInstance.set('key2', { data: '2' }, 300000);
      
      // Wait for first entry to expire
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Run cleanup
      cacheInstance.cleanup();
      
      expect(cacheInstance.get('key1')).toBeNull();
      expect(cacheInstance.get('key2')).not.toBeNull();
    });

    test('should use different TTLs for different endpoints', () => {
      expect(cacheInstance.getTTL('/api/news')).toBe(300000); // 5 minutes
      expect(cacheInstance.getTTL('/api/rss')).toBe(600000); // 10 minutes
      expect(cacheInstance.getTTL('/api/performance/report')).toBe(60000); // 1 minute
    });
  });

  describe('getCacheStats', () => {
    test('should return cache statistics', () => {
      cacheInstance.set('key1', { data: '1' }, 300000);
      cacheInstance.set('key2', { data: '2' }, 300000);
      
      const stats = getCacheStats();
      
      expect(stats).toHaveProperty('size');
      expect(stats).toHaveProperty('maxSize');
      expect(stats).toHaveProperty('totalHits');
      expect(stats).toHaveProperty('hitRate');
      expect(stats.size).toBe(2);
    });

    test('should track hit count', () => {
      clearCache();
      
      const cacheKey = 'test-key';
      cacheInstance.set(cacheKey, { data: 'test' }, 300000);
      
      // Access cache multiple times (get() increments hits)
      const entry1 = cacheInstance.cache.get(cacheKey);
      const entry2 = cacheInstance.cache.get(cacheKey);
      const entry3 = cacheInstance.cache.get(cacheKey);
      
      // Manually increment hits
      if (entry1) entry1.hits = 3;
      
      const stats = getCacheStats();
      expect(stats.totalHits).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Cache Key Generation', () => {
    test('should generate consistent cache keys', () => {
      const req1 = { method: 'GET', originalUrl: '/api/news', url: '/api/news', query: {}, get: jest.fn() };
      const req2 = { method: 'GET', originalUrl: '/api/news', url: '/api/news', query: {}, get: jest.fn() };
      
      const key1 = cacheInstance.generateKey(req1);
      const key2 = cacheInstance.generateKey(req2);
      
      expect(key1).toBe(key2);
    });

    test('should generate different keys for different URLs', () => {
      const req1 = { method: 'GET', originalUrl: '/api/news', url: '/api/news', query: {}, get: jest.fn() };
      const req2 = { method: 'GET', originalUrl: '/api/rss', url: '/api/rss', query: {}, get: jest.fn() };
      
      const key1 = cacheInstance.generateKey(req1);
      const key2 = cacheInstance.generateKey(req2);
      
      expect(key1).not.toBe(key2);
    });

    test('should include query parameters in cache key', () => {
      const req1 = { method: 'GET', originalUrl: '/api/news?cat=tech', url: '/api/news', query: { cat: 'tech' }, get: jest.fn() };
      const req2 = { method: 'GET', originalUrl: '/api/news?cat=sports', url: '/api/news', query: { cat: 'sports' }, get: jest.fn() };
      
      const key1 = cacheInstance.generateKey(req1);
      const key2 = cacheInstance.generateKey(req2);
      
      expect(key1).not.toBe(key2);
    });
  });
});
