const ArticleCache = require('@backend/services/articleCache');

describe('ArticleCache', () => {
  let cache;

  beforeEach(() => {
    cache = new ArticleCache(1); // 1 minute TTL for testing
  });

  afterEach(() => {
    cache.clear();
  });

  describe('constructor', () => {
    it('should create cache with default TTL', () => {
      const defaultCache = new ArticleCache();
      expect(defaultCache.ttl).toBe(15 * 60 * 1000); // 15 minutes
    });

    it('should create cache with custom TTL', () => {
      const customCache = new ArticleCache(30);
      expect(customCache.ttl).toBe(30 * 60 * 1000); // 30 minutes
    });
  });

  describe('generateKey', () => {
    it('should generate key from category only', () => {
      const key = cache.generateKey('business');
      expect(key).toBe('business:{}');
    });

    it('should generate key with parameters', () => {
      const key = cache.generateKey('sports', { limit: 10 });
      expect(key).toBe('sports:{"limit":10}');
    });

    it('should generate consistent keys for same inputs', () => {
      const key1 = cache.generateKey('tech', { limit: 5 });
      const key2 = cache.generateKey('tech', { limit: 5 });
      expect(key1).toBe(key2);
    });
  });

  describe('set and get', () => {
    it('should store and retrieve data', () => {
      const data = { articles: ['article1', 'article2'] };
      const key = cache.generateKey('business');
      
      cache.set(key, data);
      const retrieved = cache.get(key);

      expect(retrieved).toBeDefined();
      expect(retrieved.articles).toEqual(data.articles);
      expect(retrieved.fromCache).toBe(true);
    });

    it('should add cache metadata to retrieved data', () => {
      const data = { articles: [] };
      const key = cache.generateKey('sports');
      
      cache.set(key, data);
      const retrieved = cache.get(key);

      expect(retrieved.fromCache).toBe(true);
      expect(retrieved.cacheAge).toBeDefined();
      expect(retrieved.expiresIn).toBeDefined();
    });

    it('should return null for non-existent key', () => {
      const retrieved = cache.get('nonexistent');
      expect(retrieved).toBeNull();
    });

    it('should return null for expired entry', async () => {
      const shortCache = new ArticleCache(0.01); // 0.01 minutes = 600ms
      const data = { articles: [] };
      const key = shortCache.generateKey('business');
      
      shortCache.set(key, data);
      
      // Wait for expiration
      await new Promise(resolve => setTimeout(resolve, 700));
      
      const retrieved = shortCache.get(key);
      expect(retrieved).toBeNull();
    });
  });

  describe('has', () => {
    it('should return true for valid cached entry', () => {
      const key = cache.generateKey('business');
      cache.set(key, { articles: [] });
      
      expect(cache.has(key)).toBe(true);
    });

    it('should return false for non-existent entry', () => {
      expect(cache.has('nonexistent')).toBe(false);
    });

    it('should return false for expired entry', async () => {
      const shortCache = new ArticleCache(0.01);
      const key = shortCache.generateKey('business');
      shortCache.set(key, { articles: [] });
      
      await new Promise(resolve => setTimeout(resolve, 700));
      
      expect(shortCache.has(key)).toBe(false);
    });
  });

  describe('delete', () => {
    it('should remove specific entry', () => {
      const key = cache.generateKey('business');
      cache.set(key, { articles: [] });
      
      expect(cache.has(key)).toBe(true);
      
      cache.delete(key);
      
      expect(cache.has(key)).toBe(false);
    });

    it('should not affect other entries', () => {
      const key1 = cache.generateKey('business');
      const key2 = cache.generateKey('sports');
      
      cache.set(key1, { articles: ['a'] });
      cache.set(key2, { articles: ['b'] });
      
      cache.delete(key1);
      
      expect(cache.has(key1)).toBe(false);
      expect(cache.has(key2)).toBe(true);
    });
  });

  describe('clear', () => {
    it('should remove all entries', () => {
      cache.set('key1', { data: 'a' });
      cache.set('key2', { data: 'b' });
      cache.set('key3', { data: 'c' });
      
      expect(cache.cache.size).toBe(3);
      
      cache.clear();
      
      expect(cache.cache.size).toBe(0);
    });
  });

  describe('getStats', () => {
    it('should return cache statistics', () => {
      cache.set('key1', { data: 'a' });
      cache.set('key2', { data: 'b' });
      
      const stats = cache.getStats();
      
      expect(stats.totalEntries).toBe(2);
      expect(stats.validEntries).toBe(2);
      expect(stats.expiredEntries).toBe(0);
      expect(stats.ttlMinutes).toBe(1);
    });

    it('should count expired entries correctly', async () => {
      const shortCache = new ArticleCache(0.01);
      
      shortCache.set('key1', { data: 'a' });
      await new Promise(resolve => setTimeout(resolve, 700));
      shortCache.set('key2', { data: 'b' });
      
      const stats = shortCache.getStats();
      
      expect(stats.totalEntries).toBe(2);
      expect(stats.validEntries).toBe(1);
      expect(stats.expiredEntries).toBe(1);
    });

    it('should return zero oldest age for empty cache', () => {
      const stats = cache.getStats();
      expect(stats.oldestEntryAge).toBe(0);
    });
  });

  describe('cleanup', () => {
    it('should remove expired entries', async () => {
      const shortCache = new ArticleCache(0.01);
      
      shortCache.set('key1', { data: 'a' });
      shortCache.set('key2', { data: 'b' });
      
      await new Promise(resolve => setTimeout(resolve, 700));
      
      shortCache.set('key3', { data: 'c' });
      
      const removed = shortCache.cleanup();
      
      expect(removed).toBe(2);
      expect(shortCache.cache.size).toBe(1);
      expect(shortCache.has('key3')).toBe(true);
    });

    it('should return 0 when no expired entries', () => {
      cache.set('key1', { data: 'a' });
      cache.set('key2', { data: 'b' });
      
      const removed = cache.cleanup();
      
      expect(removed).toBe(0);
      expect(cache.cache.size).toBe(2);
    });
  });

  describe('cache age calculation', () => {
    it('should track cache age correctly', async () => {
      const key = cache.generateKey('business');
      cache.set(key, { articles: [] });
      
      await new Promise(resolve => setTimeout(resolve, 1100)); // Wait 1.1 seconds
      
      const retrieved = cache.get(key);
      
      expect(retrieved.cacheAge).toBeGreaterThanOrEqual(1);
      expect(retrieved.expiresIn).toBeLessThan(60);
    });
  });
});
