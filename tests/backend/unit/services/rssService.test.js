const RSSService = require('@backend/services/rssService');
const { isValidCategory } = require('@backend/config/rssFeeds');

// Mock rss-parser
jest.mock('rss-parser');
const Parser = require('rss-parser');

describe('RSSService', () => {
  let rssService;
  let mockParser;

  const mockFeedData = {
    title: 'Test Feed Title',
    link: 'https://example.com',
    description: 'Test Feed Description',
    lastBuildDate: '2025-11-08T10:00:00Z',
    image: { url: 'https://example.com/logo.png' },
    items: [
      {
        title: 'Test Article 1',
        link: 'https://example.com/article1',
        pubDate: '2025-11-08T09:00:00Z',
        creator: 'John Doe',
        description: '<p>Test description with <strong>HTML</strong> tags</p>',
        guid: 'article1',
        enclosure: { url: 'https://example.com/image1.jpg' }
      },
      {
        title: 'Test Article 2',
        link: 'https://example.com/article2',
        pubDate: '2025-11-08T08:00:00Z',
        author: 'Jane Smith',
        contentSnippet: 'Test snippet',
        guid: 'article2'
      }
    ]
  };

  beforeEach(() => {
    mockParser = {
      parseURL: jest.fn()
    };
    Parser.mockImplementation(() => mockParser);
    rssService = new RSSService();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should create an instance with parser', () => {
      expect(rssService).toBeDefined();
      expect(rssService.parser).toBeDefined();
      expect(Parser).toHaveBeenCalledWith(expect.objectContaining({
        timeout: 10000
      }));
    });
  });

  describe('parseFeed', () => {
    it('should successfully parse a valid feed', async () => {
      mockParser.parseURL.mockResolvedValue(mockFeedData);

      const result = await rssService.parseFeed('https://example.com/rss');

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockFeedData);
      expect(mockParser.parseURL).toHaveBeenCalledWith('https://example.com/rss');
    });

    it('should handle parsing errors', async () => {
      const error = new Error('Network error');
      mockParser.parseURL.mockRejectedValue(error);

      const result = await rssService.parseFeed('https://example.com/rss');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Network error');
    });
  });

  describe('fetchArticlesByCategory', () => {
    it('should fetch articles for valid category', async () => {
      mockParser.parseURL.mockResolvedValue(mockFeedData);

      const result = await rssService.fetchArticlesByCategory('business', 5);

      expect(result.success).toBe(true);
      expect(result.category).toBe('business');
      expect(result.articles).toBeDefined();
      expect(result.articles.length).toBeLessThanOrEqual(5);
      expect(result.fetchedAt).toBeDefined();
    });

    it('should return error for invalid category', async () => {
      const result = await rssService.fetchArticlesByCategory('invalid', 5);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid category');
    });

    it('should limit number of articles returned', async () => {
      mockParser.parseURL.mockResolvedValue(mockFeedData);

      const result = await rssService.fetchArticlesByCategory('business', 1);

      expect(result.success).toBe(true);
      expect(result.articles.length).toBe(1);
    });

    it('should include feed metadata', async () => {
      mockParser.parseURL.mockResolvedValue(mockFeedData);

      const result = await rssService.fetchArticlesByCategory('business');

      expect(result.feedTitle).toBe('Test Feed Title');
      expect(result.feedLink).toBe('https://example.com');
      expect(result.count).toBe(2);
    });
  });

  describe('fetchMultipleCategories', () => {
    it('should fetch articles from multiple categories', async () => {
      mockParser.parseURL.mockResolvedValue(mockFeedData);

      const result = await rssService.fetchMultipleCategories(['business', 'sports'], 5);

      expect(result.success).toBe(true);
      expect(result.results.business).toBeDefined();
      expect(result.results.sports).toBeDefined();
      expect(result.fetchedAt).toBeDefined();
    });

    it('should handle mixed valid and invalid categories', async () => {
      mockParser.parseURL.mockResolvedValue(mockFeedData);

      const result = await rssService.fetchMultipleCategories(['business', 'invalid'], 5);

      expect(result.success).toBe(true);
      expect(result.results.business).toBeDefined();
      expect(result.errors).toBeDefined();
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should return errors for all invalid categories', async () => {
      const result = await rssService.fetchMultipleCategories(['invalid1', 'invalid2'], 5);

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors.length).toBe(2);
    });
  });

  describe('processArticles', () => {
    it('should process articles correctly', () => {
      const articles = rssService.processArticles(mockFeedData.items, 'business', 'ht-business', 'Hindustan Times', 10);

      expect(articles).toHaveLength(2);
      expect(articles[0]).toHaveProperty('title');
      expect(articles[0]).toHaveProperty('link');
      expect(articles[0]).toHaveProperty('category', 'business');
      expect(articles[0]).toHaveProperty('source', 'Hindustan Times');
      expect(articles[0]).toHaveProperty('sourceProvider', 'ht-business');
    });

    it('should extract image URLs from enclosures', () => {
      const articles = rssService.processArticles(mockFeedData.items, 'business', 'ht-business', 'Hindustan Times', 10);

      expect(articles[0].imageUrl).toBe('https://example.com/image1.jpg');
    });

    it('should handle missing optional fields', () => {
      const minimalItems = [{
        title: 'Minimal Article',
        link: 'https://example.com/minimal'
      }];

      const articles = rssService.processArticles(minimalItems, 'sports', 'ht-sports', 'Hindustan Times', 10);

      expect(articles).toHaveLength(1);
      expect(articles[0].title).toBe('Minimal Article');
      expect(articles[0].source).toBe('Hindustan Times');
      expect(articles[0].sourceProvider).toBe('ht-sports');
      expect(articles[0].description).toBe('');
    });

    it('should respect the limit parameter', () => {
      const articles = rssService.processArticles(mockFeedData.items, 'business', 'ht-business', 'Hindustan Times', 1);

      expect(articles).toHaveLength(1);
    });
  });

  describe('cleanDescription', () => {
    it('should remove HTML tags', () => {
      const html = '<p>Test <strong>bold</strong> text</p>';
      const cleaned = rssService.cleanDescription(html);

      expect(cleaned).toBe('Test bold text');
    });

    it('should decode HTML entities', () => {
      const html = 'Test&nbsp;&amp;&nbsp;text';
      const cleaned = rssService.cleanDescription(html);

      expect(cleaned).toBe('Test & text');
    });

    it('should limit description length to 300 characters', () => {
      const longText = 'a'.repeat(400);
      const cleaned = rssService.cleanDescription(longText);

      expect(cleaned.length).toBe(300);
      expect(cleaned.endsWith('...')).toBe(true);
    });

    it('should trim whitespace', () => {
      const text = '  Test text  ';
      const cleaned = rssService.cleanDescription(text);

      expect(cleaned).toBe('Test text');
    });
  });

  describe('getFeedMetadata', () => {
    it('should return metadata for valid source', async () => {
      mockParser.parseURL.mockResolvedValue(mockFeedData);

      const source = {
        id: 'ht-business',
        name: 'Hindustan Times Business',
        url: 'https://www.hindustantimes.com/feeds/rss/business/rssfeed.xml',
        category: 'business'
      };

      const result = await rssService.getFeedMetadata(source);

      expect(result.success).toBe(true);
      expect(result.category).toBe('business');
      expect(result.title).toBe('Test Feed Title');
      expect(result.description).toBe('Test Feed Description');
      expect(result.link).toBe('https://example.com');
    });

    it('should return error for invalid source', async () => {
      const result = await rssService.getFeedMetadata(null);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Invalid source object');
    });

    it('should handle parsing errors', async () => {
      mockParser.parseURL.mockRejectedValue(new Error('Parse error'));

      const source = {
        id: 'ht-business',
        name: 'Hindustan Times Business',
        url: 'https://www.hindustantimes.com/feeds/rss/business/rssfeed.xml',
        category: 'business'
      };

      const result = await rssService.getFeedMetadata(source);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Parse error');
    });
  });

  describe('fetchAllCategories', () => {
    it('should fetch articles from all categories', async () => {
      mockParser.parseURL.mockResolvedValue(mockFeedData);

      const result = await rssService.fetchAllCategories(3);

      expect(result.success).toBe(true);
      expect(Object.keys(result.results).length).toBeGreaterThan(0);
    });
  });
});
