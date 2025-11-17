/**
 * Integration Tests for NewsAggregatorService
 * Tests uncovered branches to improve coverage
 */

const NewsAggregatorService = require('../../../src/backend/src/services/newsAggregatorService');
const NewsSourceService = require('../../../src/backend/src/services/newsSourceService');
const RSSService = require('../../../src/backend/src/services/rssService');

// Mock Firebase Admin
jest.mock('firebase-admin', () => {
  const mockAuth = () => ({
    verifyIdToken: jest.fn().mockResolvedValue({
      uid: 'test-uid',
      email: 'test@test.com'
    })
  });

  const mockFirestore = () => ({
    collection: jest.fn().mockReturnThis(),
    doc: jest.fn().mockReturnThis(),
    get: jest.fn().mockResolvedValue({
      exists: true,
      data: () => ({ enabled: true })
    })
  });

  return {
    auth: mockAuth,
    firestore: mockFirestore,
    initializeApp: jest.fn(),
    credential: {
      cert: jest.fn()
    }
  };
});

describe('NewsAggregatorService - Integration Tests', () => {
  let service;
  let mockNewsSourceService;
  let mockRSSService;

  beforeEach(() => {
    service = new NewsAggregatorService();
    mockNewsSourceService = service.newsSourceService;
    mockRSSService = service.rssService;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('fetchArticlesForUser - Branch Coverage', () => {
    test('should throw error when preferences is null', async () => {
      await expect(service.fetchArticlesForUser(null, 10))
        .rejects.toThrow('User preferences must include at least one category');
    });

    test('should throw error when preferences is undefined', async () => {
      await expect(service.fetchArticlesForUser(undefined, 10))
        .rejects.toThrow('User preferences must include at least one category');
    });

    test('should throw error when categories array is empty', async () => {
      const preferences = {
        categories: [],
        keywords: []
      };

      await expect(service.fetchArticlesForUser(preferences, 10))
        .rejects.toThrow('User preferences must include at least one category');
    });

    test('should throw error when categories is not present', async () => {
      const preferences = {
        keywords: ['tech']
      };

      await expect(service.fetchArticlesForUser(preferences, 10))
        .rejects.toThrow('User preferences must include at least one category');
    });

    test('should throw error when no enabled sources found', async () => {
      jest.spyOn(mockNewsSourceService, 'getAllSources').mockResolvedValue([]);

      const preferences = {
        categories: ['technology'],
        keywords: []
      };

      await expect(service.fetchArticlesForUser(preferences, 10))
        .rejects.toThrow('No enabled news sources found in Firestore');
    });

    test('should throw error when getAllSources returns null', async () => {
      jest.spyOn(mockNewsSourceService, 'getAllSources').mockResolvedValue(null);

      const preferences = {
        categories: ['technology'],
        keywords: []
      };

      await expect(service.fetchArticlesForUser(preferences, 10))
        .rejects.toThrow('No enabled news sources found in Firestore');
    });

    test('should filter sources when sources array is provided', async () => {
      const mockSources = [
        { id: '1', source: 'hindustan times', enabled: true },
        { id: '2', source: 'bbc news', enabled: true },
        { id: '3', source: 'cnn', enabled: true }
      ];

      jest.spyOn(mockNewsSourceService, 'getAllSources').mockResolvedValue(mockSources);
      jest.spyOn(mockRSSService, 'fetchMultipleCategories').mockResolvedValue({
        success: true,
        results: {
          technology: {
            success: true,
            articles: [
              {
                title: 'Tech News',
                description: 'Latest tech',
                pubDate: new Date().toISOString(),
                link: 'http://example.com/1',
                category: 'technology'
              }
            ]
          }
        }
      });

      const preferences = {
        categories: ['technology'],
        sources: ['hindustan times', 'bbc news'],
        keywords: []
      };

      await service.fetchArticlesForUser(preferences, 10);

      // Verify sources were filtered
      const rssCall = mockRSSService.fetchMultipleCategories.mock.calls[0];
      const filteredSources = rssCall[1];
      expect(filteredSources).toHaveLength(2);
      expect(filteredSources.map(s => s.source)).toEqual(['hindustan times', 'bbc news']);
    });

    test('should use all sources when sources array is empty', async () => {
      const mockSources = [
        { id: '1', source: 'hindustan times', enabled: true },
        { id: '2', source: 'bbc news', enabled: true }
      ];

      jest.spyOn(mockNewsSourceService, 'getAllSources').mockResolvedValue(mockSources);
      jest.spyOn(mockRSSService, 'fetchMultipleCategories').mockResolvedValue({
        success: true,
        results: {
          technology: {
            success: true,
            articles: []
          }
        }
      });

      const preferences = {
        categories: ['technology'],
        sources: [],
        keywords: []
      };

      await service.fetchArticlesForUser(preferences, 10);

      // Verify all sources were used
      const rssCall = mockRSSService.fetchMultipleCategories.mock.calls[0];
      const usedSources = rssCall[1];
      expect(usedSources).toHaveLength(2);
    });

    test('should use all sources when sources is not an array', async () => {
      const mockSources = [
        { id: '1', source: 'hindustan times', enabled: true }
      ];

      jest.spyOn(mockNewsSourceService, 'getAllSources').mockResolvedValue(mockSources);
      jest.spyOn(mockRSSService, 'fetchMultipleCategories').mockResolvedValue({
        success: true,
        results: {
          technology: {
            success: true,
            articles: []
          }
        }
      });

      const preferences = {
        categories: ['technology'],
        sources: 'invalid-not-array',
        keywords: []
      };

      await service.fetchArticlesForUser(preferences, 10);

      // Verify all sources were used
      const rssCall = mockRSSService.fetchMultipleCategories.mock.calls[0];
      const usedSources = rssCall[1];
      expect(usedSources).toHaveLength(1);
    });

    test('should throw error when RSS fetch fails', async () => {
      const mockSources = [
        { id: '1', source: 'hindustan times', enabled: true }
      ];

      jest.spyOn(mockNewsSourceService, 'getAllSources').mockResolvedValue(mockSources);
      jest.spyOn(mockRSSService, 'fetchMultipleCategories').mockResolvedValue({
        success: false,
        error: 'Network error'
      });

      const preferences = {
        categories: ['technology'],
        keywords: []
      };

      await expect(service.fetchArticlesForUser(preferences, 10))
        .rejects.toThrow('Failed to fetch articles from RSS feeds');
    });

    test('should filter by keywords when keywords array is provided', async () => {
      const mockSources = [
        { id: '1', source: 'hindustan times', enabled: true }
      ];

      const mockArticles = [
        {
          title: 'AI Revolution',
          description: 'Artificial intelligence changing the world',
          content: 'Machine learning and deep learning',
          pubDate: new Date().toISOString(),
          link: 'http://example.com/1',
          category: 'technology'
        },
        {
          title: 'Sports Update',
          description: 'Latest football news',
          content: 'Championship results',
          pubDate: new Date().toISOString(),
          link: 'http://example.com/2',
          category: 'technology'
        }
      ];

      jest.spyOn(mockNewsSourceService, 'getAllSources').mockResolvedValue(mockSources);
      jest.spyOn(mockRSSService, 'fetchMultipleCategories').mockResolvedValue({
        success: true,
        results: {
          technology: {
            success: true,
            articles: mockArticles
          }
        }
      });

      const preferences = {
        categories: ['technology'],
        keywords: ['AI', 'machine learning'],
        sources: []
      };

      const result = await service.fetchArticlesForUser(preferences, 10);

      // Should only return the AI article
      expect(result).toHaveLength(1);
      expect(result[0].title).toContain('AI Revolution');
    });

    test('should not filter when keywords array is empty', async () => {
      const mockSources = [
        { id: '1', source: 'hindustan times', enabled: true }
      ];

      const mockArticles = [
        {
          title: 'Article 1',
          description: 'Description 1',
          pubDate: new Date().toISOString(),
          link: 'http://example.com/1',
          category: 'technology'
        },
        {
          title: 'Article 2',
          description: 'Description 2',
          pubDate: new Date().toISOString(),
          link: 'http://example.com/2',
          category: 'technology'
        }
      ];

      jest.spyOn(mockNewsSourceService, 'getAllSources').mockResolvedValue(mockSources);
      jest.spyOn(mockRSSService, 'fetchMultipleCategories').mockResolvedValue({
        success: true,
        results: {
          technology: {
            success: true,
            articles: mockArticles
          }
        }
      });

      const preferences = {
        categories: ['technology'],
        keywords: [],
        sources: []
      };

      const result = await service.fetchArticlesForUser(preferences, 10);

      // Should return all articles when no keywords
      expect(result).toHaveLength(2);
    });

    test('should not filter when keywords is not an array', async () => {
      const mockSources = [
        { id: '1', source: 'hindustan times', enabled: true }
      ];

      const mockArticles = [
        {
          title: 'Article 1',
          description: 'Description 1',
          pubDate: new Date().toISOString(),
          link: 'http://example.com/1',
          category: 'technology'
        }
      ];

      jest.spyOn(mockNewsSourceService, 'getAllSources').mockResolvedValue(mockSources);
      jest.spyOn(mockRSSService, 'fetchMultipleCategories').mockResolvedValue({
        success: true,
        results: {
          technology: {
            success: true,
            articles: mockArticles
          }
        }
      });

      const preferences = {
        categories: ['technology'],
        keywords: 'not-an-array',
        sources: []
      };

      const result = await service.fetchArticlesForUser(preferences, 10);

      expect(result).toHaveLength(1);
    });

    test('should handle category with no articles', async () => {
      const mockSources = [
        { id: '1', source: 'hindustan times', enabled: true }
      ];

      jest.spyOn(mockNewsSourceService, 'getAllSources').mockResolvedValue(mockSources);
      jest.spyOn(mockRSSService, 'fetchMultipleCategories').mockResolvedValue({
        success: true,
        results: {
          technology: {
            success: true,
            articles: null // No articles
          }
        }
      });

      const preferences = {
        categories: ['technology'],
        keywords: [],
        sources: []
      };

      const result = await service.fetchArticlesForUser(preferences, 10);

      expect(result).toHaveLength(0);
    });

    test('should handle category with failed fetch', async () => {
      const mockSources = [
        { id: '1', source: 'hindustan times', enabled: true }
      ];

      jest.spyOn(mockNewsSourceService, 'getAllSources').mockResolvedValue(mockSources);
      jest.spyOn(mockRSSService, 'fetchMultipleCategories').mockResolvedValue({
        success: true,
        results: {
          technology: {
            success: false,
            error: 'Feed timeout'
          }
        }
      });

      const preferences = {
        categories: ['technology'],
        keywords: [],
        sources: []
      };

      const result = await service.fetchArticlesForUser(preferences, 10);

      expect(result).toHaveLength(0);
    });
  });

  describe('filterByKeywordsArray - Branch Coverage', () => {
    test('should return all articles when keywords is null', () => {
      const articles = [{ title: 'Test' }];
      const result = service.filterByKeywordsArray(articles, null);
      expect(result).toEqual(articles);
    });

    test('should return all articles when keywords is undefined', () => {
      const articles = [{ title: 'Test' }];
      const result = service.filterByKeywordsArray(articles, undefined);
      expect(result).toEqual(articles);
    });

    test('should return all articles when keywords is not an array', () => {
      const articles = [{ title: 'Test' }];
      const result = service.filterByKeywordsArray(articles, 'not-array');
      expect(result).toEqual(articles);
    });

    test('should return all articles when keywords array is empty', () => {
      const articles = [{ title: 'Test' }];
      const result = service.filterByKeywordsArray(articles, []);
      expect(result).toEqual(articles);
    });

    test('should filter articles by title', () => {
      const articles = [
        { title: 'AI Revolution', description: '', content: '' },
        { title: 'Sports News', description: '', content: '' }
      ];
      const result = service.filterByKeywordsArray(articles, ['AI']);
      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('AI Revolution');
    });

    test('should filter articles by description', () => {
      const articles = [
        { title: 'Article 1', description: 'About blockchain technology', content: '' },
        { title: 'Article 2', description: 'About sports', content: '' }
      ];
      const result = service.filterByKeywordsArray(articles, ['blockchain']);
      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('Article 1');
    });

    test('should filter articles by content', () => {
      const articles = [
        { title: 'Article 1', description: '', content: 'Deep dive into machine learning' },
        { title: 'Article 2', description: '', content: 'Weather update' }
      ];
      const result = service.filterByKeywordsArray(articles, ['machine learning']);
      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('Article 1');
    });

    test('should be case insensitive', () => {
      const articles = [
        { title: 'AI Revolution', description: '', content: '' }
      ];
      const result = service.filterByKeywordsArray(articles, ['ai', 'AI', 'Ai']);
      expect(result).toHaveLength(1);
    });

    test('should match any keyword (OR logic)', () => {
      const articles = [
        { title: 'AI News', description: '', content: '' },
        { title: 'Blockchain Update', description: '', content: '' },
        { title: 'Weather Report', description: '', content: '' }
      ];
      const result = service.filterByKeywordsArray(articles, ['AI', 'blockchain']);
      expect(result).toHaveLength(2);
    });
  });

  describe('filterByKeywords - Branch Coverage', () => {
    test('should return all articles when keywords is empty string', () => {
      const articles = [{ title: 'Test' }];
      const result = service.filterByKeywords(articles, '');
      expect(result).toEqual(articles);
    });

    test('should return all articles when keywords is whitespace only', () => {
      const articles = [{ title: 'Test' }];
      const result = service.filterByKeywords(articles, '   ');
      expect(result).toEqual(articles);
    });

    test('should handle comma-separated keywords', () => {
      const articles = [
        { title: 'AI News', description: '', content: '' },
        { title: 'Sports', description: '', content: '' }
      ];
      const result = service.filterByKeywords(articles, 'AI, machine learning');
      expect(result).toHaveLength(1);
    });

    test('should trim whitespace from keywords', () => {
      const articles = [
        { title: 'AI Revolution', description: '', content: '' }
      ];
      const result = service.filterByKeywords(articles, '  AI  , machine learning  ');
      expect(result).toHaveLength(1);
    });

    test('should filter empty keywords after split', () => {
      const articles = [
        { title: 'AI Revolution', description: '', content: '' }
      ];
      const result = service.filterByKeywords(articles, 'AI,,,,machine learning');
      expect(result).toHaveLength(1);
    });
  });
});
