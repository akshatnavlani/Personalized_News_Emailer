const request = require('supertest');
const express = require('express');

// Create mock functions at the top level
const mockFetchArticlesByCategory = jest.fn();
const mockFetchMultipleCategories = jest.fn();
const mockFetchAllCategories = jest.fn();
const mockCacheGet = jest.fn();
const mockCacheSet = jest.fn();
const mockCacheGenerateKey = jest.fn((cat, params) => `${cat}:${JSON.stringify(params || {})}`);
const mockCacheGetStats = jest.fn();
const mockCacheClear = jest.fn();
const mockGetCategories = jest.fn();
const mockGetAllSources = jest.fn();

// Mock the services BEFORE importing routes
jest.mock('@backend/services/rssService', () => {
  return jest.fn().mockImplementation(() => ({
    fetchArticlesByCategory: mockFetchArticlesByCategory,
    fetchMultipleCategories: mockFetchMultipleCategories,
    fetchAllCategories: mockFetchAllCategories
  }));
});

jest.mock('@backend/services/articleCache', () => {
  return jest.fn().mockImplementation(() => ({
    get: mockCacheGet,
    set: mockCacheSet,
    generateKey: mockCacheGenerateKey,
    getStats: mockCacheGetStats,
    clear: mockCacheClear
  }));
});

jest.mock('@backend/services/newsSourceService', () => {
  return jest.fn().mockImplementation(() => ({
    getCategories: mockGetCategories,
    getAllSources: mockGetAllSources
  }));
});

const newsRoutes = require('@backend/routes/newsRoutes');

// Create test app
const app = express();
app.use(express.json());
app.use('/api/news', newsRoutes);

describe('News API Routes', () => {
  const mockArticles = [
    {
      title: 'Test Article 1',
      link: 'https://example.com/1',
      pubDate: '2025-11-08T10:00:00Z',
      category: 'business',
      description: 'Test description',
      source: 'Hindustan Times'
    },
    {
      title: 'Test Article 2',
      link: 'https://example.com/2',
      pubDate: '2025-11-08T09:00:00Z',
      category: 'business',
      description: 'Another test',
      source: 'Hindustan Times'
    }
  ];

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();
    
    // Set default return values
    mockCacheGet.mockReturnValue(null);
    mockCacheGetStats.mockReturnValue({ 
      totalEntries: 0, 
      validEntries: 0, 
      expiredEntries: 0 
    });
    mockGetCategories.mockResolvedValue([
      'business', 'sports', 'technology', 'politics', 
      'entertainment', 'world', 'health', 'science'
    ]);
    mockGetAllSources.mockResolvedValue([
      { source: 'ht-business', category: 'business', enabled: true },
      { source: 'ht-sports', category: 'sports', enabled: true }
    ]);
  });

  describe('GET /api/news/categories', () => {
    it('should return list of categories', async () => {
      const response = await request(app).get('/api/news/categories');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.categories).toBeDefined();
      expect(Array.isArray(response.body.categories)).toBe(true);
      expect(response.body.count).toBeGreaterThan(0);
    });

    it('should include expected categories', async () => {
      const response = await request(app).get('/api/news/categories');

      expect(response.body.categories).toContain('business');
      expect(response.body.categories).toContain('sports');
      expect(response.body.categories).toContain('technology');
    });
  });

  describe('GET /api/news/:category', () => {
    it('should fetch articles for valid category', async () => {
      mockFetchArticlesByCategory.mockResolvedValue({
        success: true,
        category: 'business',
        articles: mockArticles,
        count: 2,
        fetchedAt: new Date().toISOString()
      });

      const response = await request(app).get('/api/news/business');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.category).toBe('business');
      expect(response.body.articles).toHaveLength(2);
    });

    it('should return 400 for invalid category', async () => {
      const response = await request(app).get('/api/news/invalid');

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invalid category');
      expect(response.body.availableCategories).toBeDefined();
    });

    it('should accept limit query parameter', async () => {
      mockFetchArticlesByCategory.mockResolvedValue({
        success: true,
        category: 'sports',
        articles: [mockArticles[0]],
        count: 1,
        fetchedAt: new Date().toISOString()
      });

      const response = await request(app).get('/api/news/sports?limit=5');

      expect(response.status).toBe(200);
      expect(mockFetchArticlesByCategory).toHaveBeenCalledWith(
        'sports', 
        5, 
        expect.any(Array)
      );
    });

    it('should use default limit if not provided', async () => {
      mockFetchArticlesByCategory.mockResolvedValue({
        success: true,
        category: 'business',
        articles: mockArticles,
        count: 2,
        fetchedAt: new Date().toISOString()
      });

      const response = await request(app).get('/api/news/business');

      expect(response.status).toBe(200);
      expect(mockFetchArticlesByCategory).toHaveBeenCalledWith(
        'business', 
        10, 
        expect.any(Array)
      );
    });

    it('should handle RSS service errors', async () => {
      mockFetchArticlesByCategory.mockResolvedValue({
        success: false,
        error: 'Network error'
      });

      const response = await request(app).get('/api/news/business');

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/news/latest', () => {
    it('should fetch latest articles from all categories', async () => {
      mockFetchAllCategories.mockResolvedValue({
        success: true,
        results: {
          business: { articles: [mockArticles[0]], count: 1 },
          sports: { articles: [mockArticles[1]], count: 1 }
        },
        fetchedAt: new Date().toISOString()
      });

      const response = await request(app).get('/api/news/latest');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.results).toBeDefined();
    });

    it('should accept limit query parameter', async () => {
      mockFetchAllCategories.mockResolvedValue({
        success: true,
        results: {},
        fetchedAt: new Date().toISOString()
      });

      await request(app).get('/api/news/latest?limit=3');

      expect(mockFetchAllCategories).toHaveBeenCalledWith(
        expect.any(Array),
        3
      );
    });

    it('should use default limit if not provided', async () => {
      mockFetchAllCategories.mockResolvedValue({
        success: true,
        results: {},
        fetchedAt: new Date().toISOString()
      });

      await request(app).get('/api/news/latest');

      expect(mockFetchAllCategories).toHaveBeenCalledWith(
        expect.any(Array),
        5
      );
    });
  });

  describe('GET /api/news/multiple/fetch', () => {
    it('should fetch articles from multiple categories', async () => {
      mockFetchMultipleCategories.mockResolvedValue({
        success: true,
        results: {
          business: { articles: [mockArticles[0]], count: 1 },
          sports: { articles: [mockArticles[1]], count: 1 }
        },
        fetchedAt: new Date().toISOString()
      });

      const response = await request(app)
        .get('/api/news/multiple/fetch?categories=business,sports');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.results.business).toBeDefined();
      expect(response.body.results.sports).toBeDefined();
    });

    it('should return 400 if categories parameter is missing', async () => {
      const response = await request(app).get('/api/news/multiple/fetch');

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Missing required parameter');
    });

    it('should return 400 for invalid categories', async () => {
      const response = await request(app)
        .get('/api/news/multiple/fetch?categories=business,invalid');

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invalid categories');
    });

    it('should trim whitespace from category names', async () => {
      mockFetchMultipleCategories.mockResolvedValue({
        success: true,
        results: {},
        fetchedAt: new Date().toISOString()
      });

      await request(app)
        .get('/api/news/multiple/fetch?categories= business , sports ');

      expect(mockFetchMultipleCategories).toHaveBeenCalledWith(
        ['business', 'sports'],
        expect.any(Array),
        5
      );
    });

    it('should accept limit parameter', async () => {
      mockFetchMultipleCategories.mockResolvedValue({
        success: true,
        results: {},
        fetchedAt: new Date().toISOString()
      });

      await request(app)
        .get('/api/news/multiple/fetch?categories=business,sports&limit=7');

      expect(mockFetchMultipleCategories).toHaveBeenCalledWith(
        ['business', 'sports'],
        expect.any(Array),
        7
      );
    });
  });

  describe('GET /api/news/cache/stats', () => {
    it('should return cache statistics', async () => {
      const response = await request(app).get('/api/news/cache/stats');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.cache).toBeDefined();
      expect(response.body.cache.totalEntries).toBeDefined();
    });
  });

  describe('POST /api/news/cache/clear', () => {
    it('should clear the cache', async () => {
      const response = await request(app).post('/api/news/cache/clear');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('cleared');
    });
  });

  describe('Cache functionality', () => {
    it('should return cached data on second request', async () => {
      const mockResult = {
        success: true,
        category: 'business',
        articles: mockArticles,
        count: 2,
        fetchedAt: new Date().toISOString()
      };

      mockFetchArticlesByCategory.mockResolvedValue(mockResult);

      // First request - cache returns null, so fetch from RSS
      mockCacheGet.mockReturnValueOnce(null);
      const response1 = await request(app).get('/api/news/business');
      expect(response1.body.fromCache).toBeUndefined();
      expect(mockCacheSet).toHaveBeenCalled();

      // Second request - cache returns cached data
      mockCacheGet.mockReturnValueOnce({
        ...mockResult,
        fromCache: true,
        cacheAge: 10
      });
      const response2 = await request(app).get('/api/news/business');
      expect(response2.body.fromCache).toBe(true);

      // RSS service should only be called once
      expect(mockFetchArticlesByCategory).toHaveBeenCalledTimes(1);
    });

    it('should cache different categories separately', async () => {
      mockCacheGet.mockReturnValue(null);
      
      mockFetchArticlesByCategory
        .mockResolvedValueOnce({
          success: true,
          category: 'business',
          articles: [mockArticles[0]],
          count: 1
        })
        .mockResolvedValueOnce({
          success: true,
          category: 'sports',
          articles: [mockArticles[1]],
          count: 1
        });

      await request(app).get('/api/news/business');
      await request(app).get('/api/news/sports');

      expect(mockFetchArticlesByCategory).toHaveBeenCalledTimes(2);
      expect(mockCacheSet).toHaveBeenCalledTimes(2);
    });
  });

  describe('Error handling', () => {
    it('should handle RSS service exceptions in category endpoint', async () => {
      mockFetchArticlesByCategory.mockRejectedValue(new Error('Network timeout'));

      const response = await request(app).get('/api/news/business');

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Internal server error');
    });

    it('should handle RSS service exceptions in latest endpoint', async () => {
      mockFetchAllCategories.mockRejectedValue(new Error('Service unavailable'));

      const response = await request(app).get('/api/news/latest');

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Internal server error');
    });

    it('should handle RSS service exceptions in multiple categories endpoint', async () => {
      mockFetchMultipleCategories.mockRejectedValue(new Error('Parse error'));

      const response = await request(app)
        .get('/api/news/multiple/fetch?categories=business,sports');

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Internal server error');
    });

    it('should handle cache stats errors', async () => {
      mockCacheGetStats.mockImplementation(() => {
        throw new Error('Cache error');
      });

      const response = await request(app).get('/api/news/cache/stats');

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to fetch cache stats');
    });

    it('should handle cache clear errors', async () => {
      mockCacheClear.mockImplementation(() => {
        throw new Error('Cache clear failed');
      });

      const response = await request(app).post('/api/news/cache/clear');

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Failed to clear cache');
    });
  });
});
