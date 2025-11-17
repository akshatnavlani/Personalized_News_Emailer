const { 
  RSS_FEEDS, 
  getCategories, 
  getFeedUrl, 
  getAllFeeds, 
  isValidCategory 
} = require('@backend/config/rssFeeds');

describe('RSS Feeds Configuration', () => {
  describe('RSS_FEEDS object', () => {
    it('should have feed configurations', () => {
      expect(RSS_FEEDS).toBeDefined();
      expect(typeof RSS_FEEDS).toBe('object');
    });

    it('should have valid feed structure', () => {
      Object.values(RSS_FEEDS).forEach(feed => {
        expect(feed).toHaveProperty('name');
        expect(feed).toHaveProperty('url');
        expect(feed).toHaveProperty('category');
        expect(feed.url).toContain('hindustantimes.com');
      });
    });

    it('should have at least 10 categories', () => {
      const categoryCount = Object.keys(RSS_FEEDS).length;
      expect(categoryCount).toBeGreaterThanOrEqual(10);
    });
  });

  describe('getCategories', () => {
    it('should return array of category keys', () => {
      const categories = getCategories();
      expect(Array.isArray(categories)).toBe(true);
      expect(categories.length).toBeGreaterThan(0);
    });

    it('should include expected categories', () => {
      const categories = getCategories();
      expect(categories).toContain('business');
      expect(categories).toContain('technology');
      expect(categories).toContain('sports');
    });
  });

  describe('getFeedUrl', () => {
    it('should return valid URL for existing category', () => {
      const url = getFeedUrl('business');
      expect(url).toBeDefined();
      expect(url).toContain('hindustantimes.com');
      expect(url).toContain('business');
    });

    it('should return null for non-existent category', () => {
      const url = getFeedUrl('nonexistent');
      expect(url).toBeNull();
    });

    it('should return URLs for all categories', () => {
      const categories = getCategories();
      categories.forEach(category => {
        const url = getFeedUrl(category);
        expect(url).toBeDefined();
        expect(typeof url).toBe('string');
      });
    });
  });

  describe('getAllFeeds', () => {
    it('should return all feed configurations', () => {
      const feeds = getAllFeeds();
      expect(feeds).toEqual(RSS_FEEDS);
    });

    it('should return object with feed properties', () => {
      const feeds = getAllFeeds();
      expect(typeof feeds).toBe('object');
      expect(Object.keys(feeds).length).toBeGreaterThan(0);
    });
  });

  describe('isValidCategory', () => {
    it('should return true for valid categories', () => {
      expect(isValidCategory('business')).toBe(true);
      expect(isValidCategory('sports')).toBe(true);
      expect(isValidCategory('technology')).toBe(true);
    });

    it('should return false for invalid categories', () => {
      expect(isValidCategory('invalid')).toBe(false);
      expect(isValidCategory('')).toBe(false);
      expect(isValidCategory(null)).toBe(false);
      expect(isValidCategory(undefined)).toBe(false);
    });

    it('should be case-sensitive', () => {
      expect(isValidCategory('Business')).toBe(false);
      expect(isValidCategory('SPORTS')).toBe(false);
    });
  });
});
