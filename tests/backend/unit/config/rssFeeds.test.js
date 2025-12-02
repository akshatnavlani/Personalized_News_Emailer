const { 
  RSS_FEEDS, 
  getCategories, 
  getFeedUrl, 
  getAllFeeds, 
  isValidCategory,
  getFeed,
  getDefaultSources
} = require('@backend/config/rssFeeds');

const ALLOWED_HOSTS = ['www.hindustantimes.com', 'www.thehindu.com'];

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
        expect(feed).toHaveProperty('source');
        expect(feed).toHaveProperty('sourceName');
        const url = new URL(feed.url);
        expect(url.protocol).toBe('https:');
        expect(ALLOWED_HOSTS).toContain(url.host);
      });
    });

    it('should have exactly 12 categories', () => {
      expect(Object.keys(RSS_FEEDS)).toHaveLength(12);
    });

    it('should key every feed by its own category', () => {
      Object.entries(RSS_FEEDS).forEach(([key, feed]) => {
        expect(feed.category).toBe(key);
      });
    });

    it('should not repeat a feed URL across categories', () => {
      const urls = Object.values(RSS_FEEDS).map(f => f.url);
      expect(new Set(urls).size).toBe(urls.length);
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

  describe('getFeed', () => {
    it('should return the full config for a category', () => {
      expect(getFeed('cricket')).toEqual(RSS_FEEDS.cricket);
    });

    it('should return null for unknown categories', () => {
      expect(getFeed('nope')).toBeNull();
    });
  });

  describe('getDefaultSources', () => {
    it('should return one enabled source per category in Firestore document shape', () => {
      const sources = getDefaultSources();
      expect(sources).toHaveLength(12);
      sources.forEach(s => {
        expect(s).toEqual(expect.objectContaining({
          id: `default_${s.category}`,
          url: RSS_FEEDS[s.category].url,
          source: RSS_FEEDS[s.category].source,
          enabled: true
        }));
      });
    });
  });
});
