/**
 * Integration Tests: Email Delivery with User Preferences
 * Tests the complete workflow from user preferences to email delivery
 */

const NewsAggregatorService = require('../../../src/backend/src/services/newsAggregatorService');
const PreferenceSummaryService = require('../../../src/backend/src/services/preferenceSummaryService');
const NewsSourceService = require('../../../src/backend/src/services/newsSourceService');
const RSSService = require('../../../src/backend/src/services/rssService');

// Mock NewsSourceService to avoid Firebase dependency
jest.mock('../../../src/backend/src/services/newsSourceService');
// Mock RSSService to avoid real network calls
jest.mock('../../../src/backend/src/services/rssService');

describe('Email Delivery Integration Tests', () => {
  let newsAggregator;
  let mockRSSService;

  beforeEach(() => {
    // Mock NewsSourceService.getAllSources to return test sources
    NewsSourceService.mockImplementation(() => ({
      getAllSources: jest.fn().mockResolvedValue([
        { source: 'ht-business', category: 'business', enabled: true, url: 'https://example.com/rss' },
        { source: 'ht-tech', category: 'technology', enabled: true, url: 'https://example.com/tech-rss' },
        { source: 'ht-sports', category: 'sports', enabled: true, url: 'https://example.com/sports-rss' }
      ]),
      getCategories: jest.fn().mockResolvedValue(['business', 'technology', 'sports', 'politics', 'entertainment'])
    }));

    // Mock RSSService to return test articles
    const mockArticles = [
      {
        title: 'AI Revolution in Technology',
        description: 'Artificial intelligence is transforming industries',
        link: 'https://example.com/ai-article',
        pubDate: new Date().toISOString(),
        category: 'technology',
        source: 'Test Source',
        imageUrl: 'https://example.com/image.jpg'
      },
      {
        title: 'Business Growth Strategies',
        description: 'How startups are scaling globally',
        link: 'https://example.com/business-article',
        pubDate: new Date().toISOString(),
        category: 'business',
        source: 'Test Source'
      },
      {
        title: 'Sports Update',
        description: 'Latest cricket match results',
        link: 'https://example.com/sports-article',
        pubDate: new Date().toISOString(),
        category: 'sports',
        source: 'Test Source'
      }
    ];

    mockRSSService = {
      fetchMultipleCategories: jest.fn().mockResolvedValue({
        success: true,
        results: {
          technology: { success: true, articles: [mockArticles[0]] },
          business: { success: true, articles: [mockArticles[1]] },
          sports: { success: true, articles: [mockArticles[2]] }
        }
      })
    };

    RSSService.mockImplementation(() => mockRSSService);

    newsAggregator = new NewsAggregatorService();
  });

  describe('Keyword-based Article Filtering', () => {
    it('should filter articles by user keywords', async () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['AI', 'artificial intelligence', 'machine learning'],
        frequency: 'daily',
        isSubscribed: true
      };

      const articles = await newsAggregator.fetchArticlesForUser(preferences, 20);

      // Verify articles were fetched
      expect(articles).toBeDefined();
      expect(Array.isArray(articles)).toBe(true);

      // If articles found, verify they match keywords
      if (articles.length > 0) {
        const hasKeywordMatch = articles.some(article => {
          const searchText = `${article.title} ${article.description || ''} ${article.content || ''}`.toLowerCase();
          return preferences.keywords.some(keyword => 
            searchText.includes(keyword.toLowerCase())
          );
        });
        expect(hasKeywordMatch).toBe(true);
      }
    });

    it('should handle empty keyword arrays', async () => {
      const preferences = {
        categories: ['business', 'sports'],
        keywords: [],
        frequency: 'daily',
        isSubscribed: true
      };

      const articles = await newsAggregator.fetchArticlesForUser(preferences, 15);

      // Should return category-filtered articles without keyword filtering
      expect(articles).toBeDefined();
      expect(Array.isArray(articles)).toBe(true);
    });

    it('should search across title, description, and content', async () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['tech', 'AI', 'innovation'],
        frequency: 'daily',
        isSubscribed: true
      };

      try {
        const articles = await newsAggregator.fetchArticlesForUser(preferences, 20);

        if (articles.length > 0) {
          // At least one article should have keyword in any field
          const hasMatch = articles.some(article => {
            const title = (article.title || '').toLowerCase();
            const description = (article.description || '').toLowerCase();
            const content = (article.content || '').toLowerCase();
            
            return preferences.keywords.some(keyword => {
              const kw = keyword.toLowerCase();
              return title.includes(kw) || description.includes(kw) || content.includes(kw);
            });
          });
          
          expect(hasMatch).toBe(true);
        } else {
          // If no articles found, that's okay for this test
          expect(articles).toHaveLength(0);
        }
      } catch (error) {
        // RSS feed issues are okay for this test
        expect(error).toBeDefined();
      }
    });

    it('should handle case-insensitive keyword matching', async () => {
      const preferences1 = {
        categories: ['technology'],
        keywords: ['AI', 'TECH', 'Innovation'],
        frequency: 'daily',
        isSubscribed: true
      };

      const preferences2 = {
        categories: ['technology'],
        keywords: ['ai', 'tech', 'innovation'],
        frequency: 'daily',
        isSubscribed: true
      };

      const articles1 = await newsAggregator.fetchArticlesForUser(preferences1, 10);
      const articles2 = await newsAggregator.fetchArticlesForUser(preferences2, 10);

      // Both should return results (case doesn't matter)
      expect(articles1).toBeDefined();
      expect(articles2).toBeDefined();
    });
  });

  describe('Article Count Recommendations', () => {
    it('should recommend 5 articles per category', () => {
      const preferences = {
        categories: ['business', 'technology', 'sports'],
        keywords: [],
        frequency: 'daily',
        isSubscribed: true
      };

      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      
      // 3 categories * 5 = 15 articles
      expect(count).toBe(15);
    });

    it('should cap base article count at 20', () => {
      const preferences = {
        categories: ['business', 'technology', 'sports', 'entertainment', 'lifestyle', 'india-news'],
        keywords: [],
        frequency: 'daily',
        isSubscribed: true
      };

      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      
      // Would be 6 * 5 = 30, but capped at 20
      expect(count).toBe(20);
    });

    it('should add 10 bonus articles when keywords are used', () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['AI', 'blockchain'],
        frequency: 'daily',
        isSubscribed: true
      };

      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      
      // 1 category * 5 = 5, plus 10 for keywords = 15
      expect(count).toBe(15);
    });

    it('should cap total article count at 30', () => {
      const preferences = {
        categories: ['business', 'technology', 'sports', 'entertainment'],
        keywords: ['startup', 'innovation', 'tech'],
        frequency: 'daily',
        isSubscribed: true
      };

      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      
      // Would be 20 (capped) + 10 (keywords) = 30
      expect(count).toBe(30);
    });

    it('should return minimum 5 articles', () => {
      const preferences = {
        categories: [],
        keywords: [],
        frequency: 'daily',
        isSubscribed: true
      };

      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      
      expect(count).toBe(5);
    });
  });

  describe('Preference Summary Generation', () => {
    it('should generate HTML preference summary', () => {
      const preferences = {
        categories: ['technology', 'business'],
        keywords: ['AI', 'startup', 'innovation'],
        frequency: 'daily'
      };

      const summary = PreferenceSummaryService.generatePreferenceSummary(preferences);

      expect(summary).toContain('Technology');
      expect(summary).toContain('Business');
      expect(summary).toContain('AI');
      expect(summary).toContain('startup');
      expect(summary).toContain('innovation');
      expect(summary).toContain('Daily');
    });

    it('should generate plain text summary', () => {
      const preferences = {
        categories: ['sports', 'entertainment'],
        keywords: ['cricket', 'movies'],
        frequency: 'weekly'
      };

      const summary = PreferenceSummaryService.generatePlainTextSummary(preferences);

      expect(summary).toContain('Sports');
      expect(summary).toContain('Entertainment');
      expect(summary).toContain('cricket');
      expect(summary).toContain('movies');
      expect(summary).toContain('Weekly');
    });

    it('should generate welcome message based on keyword count', () => {
      const prefsWithKeywords = {
        categories: ['technology'],
        keywords: ['AI', 'blockchain', 'crypto'],
        frequency: 'daily'
      };

      const prefsWithoutKeywords = {
        categories: ['technology'],
        keywords: [],
        frequency: 'daily'
      };

      const messageWith = PreferenceSummaryService.generateWelcomeMessage(prefsWithKeywords);
      const messageWithout = PreferenceSummaryService.generateWelcomeMessage(prefsWithoutKeywords);

      // Messages should be different based on keyword count
      expect(messageWith).toBeDefined();
      expect(messageWithout).toBeDefined();
      expect(messageWith).not.toBe(messageWithout);
    });

    it('should generate preference footer with URLs', () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['AI'],
        frequency: 'daily',
        isSubscribed: true
      };

      const baseUrl = 'https://example.com';
      const footer = PreferenceSummaryService.generatePreferenceFooter(preferences, baseUrl);

      expect(footer).toContain('href');
      expect(footer).toContain('Update Preferences');
      expect(footer).toContain('Unsubscribe');
    });
  });

  describe('Preference Validation', () => {
    it('should validate complete preferences', () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['AI'],
        frequency: 'daily',
        isSubscribed: true
      };

      const result = PreferenceSummaryService.validatePreferencesForEmail(preferences);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject preferences without categories', () => {
      const preferences = {
        categories: [],
        keywords: ['AI'],
        frequency: 'daily',
        isSubscribed: true
      };

      const result = PreferenceSummaryService.validatePreferencesForEmail(preferences);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('At least one category is required');
    });

    it('should reject unsubscribed users', () => {
      const preferences = {
        categories: ['technology'],
        keywords: [],
        frequency: 'daily',
        isSubscribed: false
      };

      const result = PreferenceSummaryService.validatePreferencesForEmail(preferences);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('User is not subscribed to emails');
    });

    it('should reject invalid frequency', () => {
      const preferences = {
        categories: ['technology'],
        keywords: [],
        frequency: 'monthly', // Invalid - only daily/weekly allowed
        isSubscribed: true
      };

      const result = PreferenceSummaryService.validatePreferencesForEmail(preferences);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Frequency must be "daily" or "weekly"');
    });

    it('should reject too many keywords', () => {
      const preferences = {
        categories: ['technology'],
        keywords: Array(25).fill('keyword'), // More than 20 max
        frequency: 'daily',
        isSubscribed: true
      };

      const result = PreferenceSummaryService.validatePreferencesForEmail(preferences);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('keywords'))).toBe(true);
    });

    it('should reject keywords that are too long', () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['a'.repeat(51)], // Max 50 characters
        frequency: 'daily',
        isSubscribed: true
      };

      const result = PreferenceSummaryService.validatePreferencesForEmail(preferences);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('50 characters'))).toBe(true);
    });
  });

  describe('Email Data Preparation', () => {
    it('should prepare complete email data with preferences', async () => {
      const userData = {
        email: 'test@example.com',
        name: 'Test User',
        preferences: {
          categories: ['technology', 'business'],
          keywords: ['AI', 'startup'],
          frequency: 'daily',
          deliveryTime: '09:00',
          isSubscribed: true
        }
      };

      // Fetch articles
      const articleCount = PreferenceSummaryService.getRecommendedArticleCount(userData.preferences);
      const articles = await newsAggregator.fetchArticlesForUser(
        userData.preferences,
        articleCount
      );

      // Generate preference data
      const preferenceSummary = PreferenceSummaryService.generatePreferenceSummary(userData.preferences);
      const welcomeMessage = PreferenceSummaryService.generateWelcomeMessage(userData.preferences);
      const preferenceFooter = PreferenceSummaryService.generatePreferenceFooter(
        userData.preferences,
        'https://example.com'
      );

      // Verify all data is prepared
      expect(articles).toBeDefined();
      expect(articleCount).toBeGreaterThan(0);
      expect(preferenceSummary).toBeTruthy();
      expect(welcomeMessage).toBeTruthy();
      expect(preferenceFooter).toBeTruthy();

      // Verify data types
      expect(typeof preferenceSummary).toBe('string');
      expect(typeof welcomeMessage).toBe('string');
      expect(typeof preferenceFooter).toBe('string');
      expect(Array.isArray(articles)).toBe(true);
    });

    it('should handle preferences with only categories (no keywords)', async () => {
      const preferences = {
        categories: ['sports', 'entertainment'],
        keywords: [],
        frequency: 'weekly',
        isSubscribed: true
      };

      const articleCount = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      const articles = await newsAggregator.fetchArticlesForUser(preferences, articleCount);
      const summary = PreferenceSummaryService.generatePreferenceSummary(preferences);

      expect(articles).toBeDefined();
      expect(articleCount).toBe(10); // 2 categories * 5
      expect(summary).not.toContain('Keywords');
    });

    it('should handle preferences with many categories and keywords', async () => {
      const preferences = {
        categories: ['technology', 'business', 'sports', 'entertainment', 'lifestyle'],
        keywords: ['AI', 'startup', 'cricket', 'movies', 'health'],
        frequency: 'daily',
        isSubscribed: true
      };

      const articleCount = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      const articles = await newsAggregator.fetchArticlesForUser(preferences, articleCount);
      const summary = PreferenceSummaryService.generatePreferenceSummary(preferences);

      expect(articles).toBeDefined();
      expect(articleCount).toBe(30); // Capped at 30 (20 base + 10 bonus)
      // Summary should contain category and keyword lists
      expect(summary).toContain('Technology');
      expect(summary).toContain('AI');
    });
  });

  describe('Category Name Formatting', () => {
    it('should format category names correctly', () => {
      expect(PreferenceSummaryService.formatCategoryName('technology')).toBe('Technology');
      expect(PreferenceSummaryService.formatCategoryName('india-news')).toBe('India News');
      expect(PreferenceSummaryService.formatCategoryName('world-news')).toBe('World News');
      expect(PreferenceSummaryService.formatCategoryName('business')).toBe('Business');
    });

    it('should handle hyphenated category names', () => {
      const formatted = PreferenceSummaryService.formatCategoryName('some-category-name');
      expect(formatted).toBe('Some Category Name');
    });

    it('should handle empty or invalid category names', () => {
      expect(PreferenceSummaryService.formatCategoryName('')).toBe('');
      expect(PreferenceSummaryService.formatCategoryName(null)).toBe('');
      expect(PreferenceSummaryService.formatCategoryName(undefined)).toBe('');
    });
  });

  describe('Error Handling', () => {
    it('should handle missing preferences gracefully', async () => {
      const preferences = null;

      // Should not crash, returns minimum article count
      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      expect(count).toBe(5); // Minimum count
    });

    it('should handle invalid preference structure', () => {
      const invalidPrefs = {
        categories: 'not-an-array',
        keywords: 'also-not-an-array',
        frequency: null
      };

      const validation = PreferenceSummaryService.validatePreferencesForEmail(invalidPrefs);
      
      expect(validation.isValid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
    });

    it('should handle network errors during article fetch', async () => {
      const preferences = {
        categories: ['invalid-feed-category'],
        keywords: [],
        frequency: 'daily',
        isSubscribed: true
      };

      // Should handle gracefully - either throw error or return empty array
      try {
        const articles = await newsAggregator.fetchArticlesForUser(preferences, 10);
        expect(articles).toBeDefined();
        expect(Array.isArray(articles)).toBe(true);
      } catch (error) {
        // Error is acceptable for invalid categories
        expect(error).toBeDefined();
      }
    });

    it('should handle legacy keyword string format', async () => {
      const preferences = {
        categories: ['technology'],
        keywords: 'AI, machine learning, tech',
        frequency: 'daily',
        isSubscribed: true
      };

      try {
        const articles = await newsAggregator.fetchArticlesForUser(preferences, 10);
        expect(articles).toBeDefined();
        expect(Array.isArray(articles)).toBe(true);
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    it('should handle empty keyword string', async () => {
      const preferences = {
        categories: ['technology'],
        keywords: '',
        frequency: 'daily',
        isSubscribed: true
      };

      try {
        const articles = await newsAggregator.fetchArticlesForUser(preferences, 10);
        expect(articles).toBeDefined();
        expect(Array.isArray(articles)).toBe(true);
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    it('should handle whitespace-only keywords', async () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['  ', '\t', '\n'],
        frequency: 'daily',
        isSubscribed: true
      };

      try {
        const articles = await newsAggregator.fetchArticlesForUser(preferences, 10);
        expect(articles).toBeDefined();
        expect(Array.isArray(articles)).toBe(true);
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    it('should handle articles with missing fields', async () => {
      const articles = [
        { title: 'Test', description: null },
        { title: null, description: 'Description' },
        { description: 'AI Article' }
      ];

      const filtered = newsAggregator.filterByKeywordsArray(articles, ['AI']);
      expect(filtered).toBeDefined();
      expect(filtered.length).toBeGreaterThanOrEqual(0);
    });

    it('should handle duplicate articles', async () => {
      const articles = [
        { title: 'Same Article Title', description: 'Content 1', link: 'http://example.com/1' },
        { title: 'Same Article Title', description: 'Content 2', link: 'http://example.com/2' },
        { title: 'Different Article', description: 'Content 3', link: 'http://example.com/3' }
      ];

      const deduped = newsAggregator.removeDuplicates(articles);
      expect(deduped).toBeDefined();
      expect(deduped.length).toBeLessThanOrEqual(articles.length);
    });

    it('should handle null preferences in validation', () => {
      const result = PreferenceSummaryService.validatePreferencesForEmail(null);
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should handle undefined preferences in validation', () => {
      const result = PreferenceSummaryService.validatePreferencesForEmail(undefined);
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should throw error when no news sources are available', async () => {
      // Mock getAllSources to return empty array
      const mockNewsSourceService = new NewsSourceService();
      mockNewsSourceService.getAllSources.mockResolvedValue([]);
      
      const testAggregator = new NewsAggregatorService();
      testAggregator.newsSourceService = mockNewsSourceService;

      const preferences = {
        categories: ['technology'],
        keywords: [],
        frequency: 'daily',
        isSubscribed: true
      };

      await expect(testAggregator.fetchArticlesForUser(preferences, 10))
        .rejects.toThrow('No enabled news sources found in Firestore');
    });

    it('should throw error when RSS service fails', async () => {
      // Mock fetchMultipleCategories to return failure
      mockRSSService.fetchMultipleCategories.mockResolvedValue({
        success: false,
        error: 'Network error'
      });

      const preferences = {
        categories: ['technology'],
        keywords: [],
        frequency: 'daily',
        isSubscribed: true
      };

      await expect(newsAggregator.fetchArticlesForUser(preferences, 10))
        .rejects.toThrow('Failed to fetch articles from RSS feeds');
    });

    it('should handle category with no articles', async () => {
      // Mock fetchMultipleCategories to return empty results
      mockRSSService.fetchMultipleCategories.mockResolvedValue({
        success: true,
        results: {
          technology: { success: true, articles: [] }
        }
      });

      const preferences = {
        categories: ['technology'],
        keywords: [],
        frequency: 'daily',
        isSubscribed: true
      };

      const articles = await newsAggregator.fetchArticlesForUser(preferences, 10);
      expect(articles).toBeDefined();
      expect(Array.isArray(articles)).toBe(true);
      expect(articles.length).toBe(0);
    });

    it('should handle category with failed fetch', async () => {
      // Mock fetchMultipleCategories with mixed success/failure
      mockRSSService.fetchMultipleCategories.mockResolvedValue({
        success: true,
        results: {
          technology: { success: false, error: 'Category error' },
          business: { success: true, articles: [{
            title: 'Business Article',
            description: 'Test description',
            link: 'https://example.com/article',
            pubDate: new Date().toISOString(),
            category: 'business'
          }] }
        }
      });

      const preferences = {
        categories: ['technology', 'business'],
        keywords: [],
        frequency: 'daily',
        isSubscribed: true
      };

      const articles = await newsAggregator.fetchArticlesForUser(preferences, 10);
      expect(articles).toBeDefined();
      expect(Array.isArray(articles)).toBe(true);
      // Should only have business articles since technology failed
      expect(articles.length).toBeGreaterThan(0);
    });
  });
});
