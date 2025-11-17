const NewsAggregatorService = require('../../../../src/backend/src/services/newsAggregatorService');
const RSSService = require('../../../../src/backend/src/services/rssService');
const NewsSourceService = require('../../../../src/backend/src/services/newsSourceService');

// Mock RSSService and NewsSourceService
jest.mock('../../../../src/backend/src/services/rssService');
jest.mock('../../../../src/backend/src/services/newsSourceService');

describe('NewsAggregatorService - Unit Tests', () => {
  let aggregatorService;
  let mockRSSService;
  let mockNewsSourceService;

  beforeEach(() => {
    jest.clearAllMocks();

    // Create mock RSS service
    mockRSSService = {
      fetchMultipleCategories: jest.fn()
    };

    // Create mock News Source service
    mockNewsSourceService = {
      getAllSources: jest.fn().mockResolvedValue([
        { source: 'ht-business', category: 'business', enabled: true },
        { source: 'ht-tech', category: 'technology', enabled: true }
      ])
    };

    RSSService.mockImplementation(() => mockRSSService);
    NewsSourceService.mockImplementation(() => mockNewsSourceService);
    aggregatorService = new NewsAggregatorService();
  });

  describe('fetchArticlesForUser', () => {
    const mockArticles = [
      {
        title: 'Test Article 1',
        link: 'https://example.com/1',
        description: 'Description 1',
        category: 'technology',
        pubDate: '2025-11-09T10:00:00Z',
        imageUrl: 'https://example.com/img1.jpg',
        source: 'Test Source',
        author: 'Test Author'
      },
      {
        title: 'Test Article 2',
        link: 'https://example.com/2',
        description: 'Description 2',
        category: 'business',
        pubDate: '2025-11-09T09:00:00Z',
        imageUrl: null,
        source: 'Test Source',
        author: 'Test Author'
      }
    ];

    test('should fetch articles for valid preferences', async () => {
      mockRSSService.fetchMultipleCategories.mockResolvedValue({
        success: true,
        results: {
          technology: {
            success: true,
            articles: [mockArticles[0]]
          },
          business: {
            success: true,
            articles: [mockArticles[1]]
          }
        }
      });

      const preferences = {
        categories: ['technology', 'business']
      };

      const result = await aggregatorService.fetchArticlesForUser(preferences, 10);

      expect(result).toHaveLength(2);
      expect(result[0].title).toBe('Test Article 1');
      expect(mockRSSService.fetchMultipleCategories).toHaveBeenCalled();
    });

    test('should throw error for missing categories', async () => {
      const preferences = { categories: [] };

      await expect(
        aggregatorService.fetchArticlesForUser(preferences, 10)
      ).rejects.toThrow('User preferences must include at least one category');
    });

    test('should filter articles by keywords', async () => {
      const articlesWithKeywords = [
        { ...mockArticles[0], title: 'AI and Machine Learning', description: 'About AI' },
        { ...mockArticles[1], title: 'Business News', description: 'General business' }
      ];

      mockRSSService.fetchMultipleCategories.mockResolvedValue({
        success: true,
        results: {
          technology: {
            success: true,
            articles: articlesWithKeywords
          }
        }
      });

      const preferences = {
        categories: ['technology'],
        keywords: 'AI, machine learning'
      };

      const result = await aggregatorService.fetchArticlesForUser(preferences, 10);

      expect(result.length).toBeGreaterThan(0);
      expect(result[0].title).toContain('AI');
    });
  });

  describe('filterByKeywords', () => {
    const articles = [
      { title: 'AI Technology', description: 'About artificial intelligence' },
      { title: 'Business News', description: 'Market updates' },
      { title: 'Machine Learning', description: 'Deep learning models' }
    ];

    test('should filter articles by single keyword', () => {
      const result = aggregatorService.filterByKeywords(articles, 'AI');

      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('AI Technology');
    });

    test('should filter articles by multiple keywords (OR logic)', () => {
      const result = aggregatorService.filterByKeywords(articles, 'AI, machine');

      expect(result).toHaveLength(2);
    });

    test('should return all articles if no keywords provided', () => {
      const result = aggregatorService.filterByKeywords(articles, '');

      expect(result).toHaveLength(3);
    });

    test('should be case-insensitive', () => {
      const result = aggregatorService.filterByKeywords(articles, 'ai');

      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('removeDuplicates', () => {
    test('should remove articles with duplicate titles', () => {
      const articles = [
        { title: 'Test Article' },
        { title: 'Test Article' },
        { title: 'Different Article' }
      ];

      const result = aggregatorService.removeDuplicates(articles);

      expect(result).toHaveLength(2);
    });

    test('should handle similar titles with different punctuation', () => {
      const articles = [
        { title: 'Test Article!' },
        { title: 'Test Article.' },
        { title: 'Different Article' }
      ];

      const result = aggregatorService.removeDuplicates(articles);

      expect(result).toHaveLength(2);
    });

    test('should return empty array for empty input', () => {
      const result = aggregatorService.removeDuplicates([]);

      expect(result).toHaveLength(0);
    });
  });

  describe('sortByDate', () => {
    test('should sort articles by date (newest first)', () => {
      const articles = [
        { title: 'Old', pubDate: '2025-11-01T10:00:00Z' },
        { title: 'New', pubDate: '2025-11-09T10:00:00Z' },
        { title: 'Middle', pubDate: '2025-11-05T10:00:00Z' }
      ];

      const result = aggregatorService.sortByDate(articles);

      expect(result[0].title).toBe('New');
      expect(result[1].title).toBe('Middle');
      expect(result[2].title).toBe('Old');
    });
  });

  describe('formatForEmail', () => {
    test('should format articles for email template', () => {
      const articles = [
        {
          title: 'Test Article',
          link: 'https://example.com',
          description: 'Test description',
          category: 'technology',
          pubDate: '2025-11-09T10:00:00Z',
          imageUrl: 'https://example.com/img.jpg',
          source: 'Test Source',
          author: 'Test Author'
        }
      ];

      const result = aggregatorService.formatForEmail(articles);

      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('Test Article');
      expect(result[0].category).toBe('Technology');
      expect(result[0].pubDate).toContain('2025');
    });

    test('should handle missing image URL', () => {
      const articles = [
        {
          title: 'Test',
          link: 'https://example.com',
          description: 'Test',
          category: 'tech',
          pubDate: '2025-11-09',
          imageUrl: null
        }
      ];

      const result = aggregatorService.formatForEmail(articles);

      expect(result[0].image).toBeNull();
    });
  });

  describe('formatCategoryName', () => {
    test('should format known category names', () => {
      expect(aggregatorService.formatCategoryName('technology')).toBe('Technology');
      expect(aggregatorService.formatCategoryName('business')).toBe('Business');
      expect(aggregatorService.formatCategoryName('sports')).toBe('Sports');
    });

    test('should capitalize unknown categories', () => {
      expect(aggregatorService.formatCategoryName('unknown')).toBe('Unknown');
    });
  });
});
