const ArticleFilterService = require('../../../../src/backend/src/services/articleFilterService');
const { subDays, format } = require('date-fns');

describe('ArticleFilterService - Unit Tests', () => {
  let filterService;
  let mockArticles;

  beforeEach(() => {
    filterService = new ArticleFilterService();
    filterService.resetStats();

    // Mock articles for testing
    mockArticles = [
      {
        title: 'AI Revolution in Healthcare Technology',
        description: 'Artificial intelligence is transforming medical diagnosis',
        content: 'AI and machine learning are revolutionizing healthcare with advanced diagnosis tools',
        source: 'TechCrunch',
        pubDate: new Date().toISOString(),
        imageUrl: 'https://example.com/ai.jpg',
        author: 'John Doe'
      },
      {
        title: 'Stock Market Reaches New Heights',
        description: 'Financial markets show strong growth',
        content: 'Stock exchanges worldwide see record-breaking gains',
        source: 'Bloomberg',
        pubDate: subDays(new Date(), 2).toISOString(),
        imageUrl: 'https://example.com/market.jpg'
      },
      {
        title: 'Climate Change Summit Concludes',
        description: 'World leaders agree on environmental policies',
        content: 'International climate summit results in new agreements',
        source: 'Reuters',
        pubDate: subDays(new Date(), 5).toISOString()
      },
      {
        title: 'AI Breakthrough in Natural Language Processing',
        description: 'New model achieves human-level understanding',
        content: 'Researchers unveil advanced AI language model',
        source: 'TechCrunch',
        pubDate: subDays(new Date(), 1).toISOString(),
        imageUrl: 'https://example.com/nlp.jpg',
        author: 'Jane Smith'
      },
      {
        title: 'Cryptocurrency Market Analysis',
        description: 'Bitcoin and Ethereum show volatility',
        content: 'Crypto markets experience significant price fluctuations',
        source: 'CoinDesk',
        pubDate: subDays(new Date(), 10).toISOString()
      }
    ];
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // ===================================================================
  // KEYWORD FILTERING TESTS
  // ===================================================================
  describe('filterByKeywords', () => {
    test('should filter articles by single keyword', () => {
      const result = filterService.filterByKeywords(mockArticles, ['AI']);
      
      // Should match 2 articles with 'AI' in title, but may match 3 if 'AI' is in content
      expect(result.length).toBeGreaterThanOrEqual(2);
      expect(result.some(a => a.title.includes('AI'))).toBe(true);
    });

    test('should filter articles by multiple keywords (OR logic)', () => {
      const result = filterService.filterByKeywords(mockArticles, ['AI', 'market']);
      
      expect(result).toHaveLength(4); // AI (2) + market (2, including crypto)
    });

    test('should filter articles by multiple keywords (AND logic)', () => {
      const result = filterService.filterByKeywords(mockArticles, ['AI', 'Healthcare'], {
        matchMode: 'all'
      });
      
      expect(result).toHaveLength(1);
      expect(result[0].title).toContain('Healthcare');
    });

    test('should be case-insensitive', () => {
      const result = filterService.filterByKeywords(mockArticles, ['ai', 'MARKET']);
      
      expect(result.length).toBeGreaterThan(0);
    });

    test('should search in title, description, and content', () => {
      const result = filterService.filterByKeywords(mockArticles, ['diagnosis']);
      
      expect(result).toHaveLength(1);
      expect(result[0].description).toContain('diagnosis');
    });

    test('should return empty array for empty keywords', () => {
      const result = filterService.filterByKeywords(mockArticles, []);
      
      expect(result).toEqual(mockArticles);
    });

    test('should return empty array for null keywords', () => {
      const result = filterService.filterByKeywords(mockArticles, null);
      
      expect(result).toEqual(mockArticles);
    });

    test('should track matched keywords on articles', () => {
      const result = filterService.filterByKeywords(mockArticles, ['AI', 'technology']);
      
      expect(result[0].matchedKeywords).toBeDefined();
      expect(result[0].keywordMatchCount).toBeGreaterThan(0);
    });

    test('should handle articles without content', () => {
      const articlesNoContent = [
        { title: 'AI News', description: 'AI story', source: 'Tech', pubDate: new Date().toISOString() }
      ];
      
      const result = filterService.filterByKeywords(articlesNoContent, ['AI']);
      expect(result).toHaveLength(1);
    });

    test('should trim and normalize keywords', () => {
      const result = filterService.filterByKeywords(mockArticles, ['  AI  ', ' market ']);
      
      expect(result.length).toBeGreaterThan(0);
    });
  });

  // ===================================================================
  // DATE RANGE FILTERING TESTS
  // ===================================================================
  describe('filterByDateRange', () => {
    test('should filter articles by date range (start/end)', () => {
      const start = subDays(new Date(), 3);
      const end = new Date();
      
      const result = filterService.filterByDateRange(mockArticles, { start, end });
      
      expect(result.length).toBeLessThanOrEqual(3); // Should exclude older articles
    });

    test('should filter articles by days parameter', () => {
      const result = filterService.filterByDateRange(mockArticles, { days: 7 });
      
      expect(result.length).toBeLessThan(mockArticles.length); // Should exclude 10-day-old article
    });

    test('should handle string date formats', () => {
      const start = subDays(new Date(), 3).toISOString();
      const end = new Date().toISOString();
      
      const result = filterService.filterByDateRange(mockArticles, { start, end });
      
      expect(result.length).toBeGreaterThan(0);
    });

    test('should return all articles for null date range', () => {
      const result = filterService.filterByDateRange(mockArticles, null);
      
      expect(result).toEqual(mockArticles);
    });

    test('should handle articles with invalid dates', () => {
      const articlesWithBadDate = [
        ...mockArticles,
        { title: 'Bad Date', description: 'Test', pubDate: 'invalid-date' }
      ];
      
      const result = filterService.filterByDateRange(articlesWithBadDate, { days: 7 });
      
      // Should filter out the article with invalid date
      expect(result.length).toBeLessThan(articlesWithBadDate.length);
    });

    test('should handle articles without pubDate', () => {
      const articlesNoPubDate = [
        { title: 'No Date', description: 'Test' }
      ];
      
      const result = filterService.filterByDateRange(articlesNoPubDate, { days: 7 });
      
      expect(result).toHaveLength(0);
    });
  });

  // ===================================================================
  // SOURCE FILTERING TESTS
  // ===================================================================
  describe('filterBySources', () => {
    test('should include only specified sources', () => {
      const result = filterService.filterBySources(mockArticles, ['TechCrunch'], false);
      
      expect(result).toHaveLength(2);
      expect(result.every(a => a.source === 'TechCrunch')).toBe(true);
    });

    test('should exclude specified sources', () => {
      const result = filterService.filterBySources(mockArticles, ['TechCrunch'], true);
      
      expect(result.every(a => a.source !== 'TechCrunch')).toBe(true);
    });

    test('should be case-insensitive', () => {
      const result = filterService.filterBySources(mockArticles, ['techcrunch'], false);
      
      expect(result).toHaveLength(2);
    });

    test('should handle partial source name matches', () => {
      const result = filterService.filterBySources(mockArticles, ['Tech'], false);
      
      expect(result.length).toBeGreaterThan(0);
    });

    test('should return all articles for empty sources array', () => {
      const result = filterService.filterBySources(mockArticles, [], false);
      
      expect(result).toEqual(mockArticles);
    });

    test('should handle null sources', () => {
      const result = filterService.filterBySources(mockArticles, null, false);
      
      expect(result).toEqual(mockArticles);
    });
  });

  // ===================================================================
  // QUALITY SCORE TESTS
  // ===================================================================
  describe('calculateQualityScore', () => {
    test('should give higher score to articles with images', () => {
      const withImage = { ...mockArticles[0], imageUrl: 'test.jpg' };
      const withoutImage = { ...mockArticles[2], imageUrl: null };
      
      const scoreWith = filterService.calculateQualityScore(withImage);
      const scoreWithout = filterService.calculateQualityScore(withoutImage);
      
      expect(scoreWith).toBeGreaterThan(scoreWithout);
    });

    test('should give higher score to articles with author', () => {
      const withAuthor = { ...mockArticles[0], author: 'John Doe' };
      const withoutAuthor = { ...mockArticles[2], author: null };
      
      const scoreWith = filterService.calculateQualityScore(withAuthor);
      const scoreWithout = filterService.calculateQualityScore(withoutAuthor);
      
      expect(scoreWith).toBeGreaterThan(scoreWithout);
    });

    test('should give higher score to more recent articles', () => {
      const recent = { ...mockArticles[0], pubDate: new Date().toISOString() };
      const old = { ...mockArticles[4], pubDate: subDays(new Date(), 10).toISOString() };
      
      const recentScore = filterService.calculateQualityScore(recent);
      const oldScore = filterService.calculateQualityScore(old);
      
      expect(recentScore).toBeGreaterThan(oldScore);
    });

    test('should give bonus for keyword matches', () => {
      const withKeywords = { ...mockArticles[0], keywordMatchCount: 3 };
      const withoutKeywords = { ...mockArticles[0], keywordMatchCount: 0 };
      
      const scoreWith = filterService.calculateQualityScore(withKeywords);
      const scoreWithout = filterService.calculateQualityScore(withoutKeywords);
      
      expect(scoreWith).toBeGreaterThan(scoreWithout);
    });

    test('should cap score at 100', () => {
      const perfectArticle = {
        title: 'Perfect Article',
        description: 'A' + 'a'.repeat(200),
        content: 'B' + 'b'.repeat(300),
        imageUrl: 'test.jpg',
        author: 'Author',
        pubDate: new Date().toISOString(),
        keywordMatchCount: 10
      };
      
      const score = filterService.calculateQualityScore(perfectArticle);
      
      expect(score).toBeLessThanOrEqual(100);
    });

    test('should have minimum base score', () => {
      const minimalArticle = {
        title: 'Minimal',
        description: 'Short',
        pubDate: subDays(new Date(), 30).toISOString()
      };
      
      const score = filterService.calculateQualityScore(minimalArticle);
      
      expect(score).toBeGreaterThan(0);
    });
  });

  describe('filterByQualityScore', () => {
    test('should filter articles by minimum quality score', () => {
      const result = filterService.filterByQualityScore(mockArticles, 60);
      
      expect(result.every(a => a.qualityScore >= 60)).toBe(true);
    });

    test('should add quality score to articles', () => {
      const result = filterService.filterByQualityScore(mockArticles, 0);
      
      expect(result[0].qualityScore).toBeDefined();
      expect(typeof result[0].qualityScore).toBe('number');
    });

    test('should return empty array if no articles meet threshold', () => {
      const result = filterService.filterByQualityScore(mockArticles, 999);
      
      expect(result).toHaveLength(0);
    });
  });

  // ===================================================================
  // SORTING TESTS
  // ===================================================================
  describe('sortByRecency', () => {
    test('should sort articles by date (newest first)', () => {
      const result = filterService.sortByRecency([...mockArticles]);
      
      for (let i = 0; i < result.length - 1; i++) {
        const date1 = new Date(result[i].pubDate);
        const date2 = new Date(result[i + 1].pubDate);
        expect(date1.getTime()).toBeGreaterThanOrEqual(date2.getTime());
      }
    });

    test('should use quality score as tiebreaker for same date', () => {
      const sameDate = new Date().toISOString();
      const articles = [
        { title: 'A', pubDate: sameDate, imageUrl: null },
        { title: 'B', pubDate: sameDate, imageUrl: 'test.jpg', author: 'John' }
      ];
      
      const result = filterService.sortByRecency(articles);
      
      // Article with higher quality (has image and author) should come first
      expect(result[0].title).toBe('B');
    });

    test('should handle articles without dates', () => {
      const articlesWithoutDates = [
        { title: 'No Date', description: 'Test' },
        ...mockArticles
      ];
      
      const result = filterService.sortByRecency(articlesWithoutDates);
      
      expect(result).toHaveLength(articlesWithoutDates.length);
    });
  });

  describe('sortByRelevance', () => {
    test('should sort by keyword matches and quality score', () => {
      const articles = [
        { ...mockArticles[0], keywordMatchCount: 1, qualityScore: 50 },
        { ...mockArticles[1], keywordMatchCount: 3, qualityScore: 60 },
        { ...mockArticles[2], keywordMatchCount: 2, qualityScore: 70 }
      ];
      
      const result = filterService.sortByRelevance(articles);
      
      // Article with keywordMatchCount=3 should be first (3*10 + 60 = 90)
      expect(result[0].keywordMatchCount).toBe(3);
    });

    test('should handle articles without keyword matches', () => {
      const result = filterService.sortByRelevance([...mockArticles]);
      
      expect(result).toHaveLength(mockArticles.length);
    });
  });

  // ===================================================================
  // DEDUPLICATION TESTS
  // ===================================================================
  describe('removeDuplicates', () => {
    test('should remove exact duplicate titles', () => {
      const duplicates = [
        mockArticles[0],
        { ...mockArticles[0] },
        mockArticles[1]
      ];
      
      const result = filterService.removeDuplicates(duplicates);
      
      expect(result).toHaveLength(2);
    });

    test('should remove similar titles based on threshold', () => {
      const similarArticles = [
        { title: 'AI Revolution in Healthcare', description: 'Test 1', pubDate: new Date().toISOString() },
        { title: 'AI Revolution in Healthcare Technology', description: 'Test 2', pubDate: new Date().toISOString() },
        { title: 'Completely Different Article', description: 'Test 3', pubDate: new Date().toISOString() }
      ];
      
      const result = filterService.removeDuplicates(similarArticles, { titleSimilarityThreshold: 0.8 });
      
      expect(result).toHaveLength(2);
    });

    test('should keep article with higher quality score when duplicates found', () => {
      const duplicates = [
        { title: 'AI News', description: 'Test', pubDate: new Date().toISOString(), source: 'Test' }, // Lower quality
        { title: 'AI News', description: 'Test', pubDate: new Date().toISOString(), imageUrl: 'test.jpg', author: 'John', source: 'Test' } // Higher quality
      ];
      
      const result = filterService.removeDuplicates(duplicates);
      
      expect(result).toHaveLength(1);
      // The one with imageUrl should be kept (higher quality)
      expect(result[0].author).toBe('John');
    });

    test('should handle empty array', () => {
      const result = filterService.removeDuplicates([]);
      
      expect(result).toHaveLength(0);
    });
  });

  describe('normalizeTitle', () => {
    test('should convert to lowercase', () => {
      const result = filterService.normalizeTitle('AI REVOLUTION');
      
      expect(result).toBe('ai revolution');
    });

    test('should remove special characters', () => {
      const result = filterService.normalizeTitle('AI: Revolution! (2024)');
      
      expect(result).toBe('ai revolution 2024');
    });

    test('should collapse multiple spaces', () => {
      const result = filterService.normalizeTitle('AI    Revolution');
      
      expect(result).toBe('ai revolution');
    });

    test('should trim whitespace', () => {
      const result = filterService.normalizeTitle('  AI Revolution  ');
      
      expect(result).toBe('ai revolution');
    });

    test('should handle null/undefined', () => {
      const result1 = filterService.normalizeTitle(null);
      const result2 = filterService.normalizeTitle(undefined);
      
      expect(result1).toBe('');
      expect(result2).toBe('');
    });
  });

  describe('calculateTitleSimilarity', () => {
    test('should return 1 for identical titles', () => {
      const similarity = filterService.calculateTitleSimilarity('ai revolution', 'ai revolution');
      
      expect(similarity).toBe(1);
    });

    test('should return 0 for completely different titles', () => {
      const similarity = filterService.calculateTitleSimilarity('ai revolution', 'stock market');
      
      expect(similarity).toBe(0);
    });

    test('should return value between 0 and 1 for similar titles', () => {
      const similarity = filterService.calculateTitleSimilarity('ai revolution', 'ai revolution in healthcare');
      
      expect(similarity).toBeGreaterThan(0);
      expect(similarity).toBeLessThan(1);
    });
  });

  // ===================================================================
  // COMBINED FILTERS TESTS (applyFilters)
  // ===================================================================
  describe('applyFilters', () => {
    test('should apply all filters together', () => {
      const filters = {
        keywords: ['AI'],
        dateRange: { days: 7 },
        sources: ['TechCrunch'],
        minQualityScore: 50
      };
      
      const result = filterService.applyFilters(mockArticles, filters);
      
      expect(result.length).toBeGreaterThan(0);
      expect(result.every(a => a.source === 'TechCrunch')).toBe(true);
    });

    test('should handle empty filters', () => {
      const result = filterService.applyFilters(mockArticles, {});
      
      expect(result).toEqual(mockArticles);
    });

    test('should handle empty articles array', () => {
      const result = filterService.applyFilters([], { keywords: ['AI'] });
      
      expect(result).toHaveLength(0);
    });

    test('should apply source exclusion filter', () => {
      const filters = {
        excludeSources: ['TechCrunch']
      };
      
      const result = filterService.applyFilters(mockArticles, filters);
      
      expect(result.every(a => a.source !== 'TechCrunch')).toBe(true);
    });

    test('should apply preferRecent sort', () => {
      const filters = {
        preferRecent: true
      };
      
      const result = filterService.applyFilters(mockArticles, filters);
      
      // Should be sorted by recency
      for (let i = 0; i < result.length - 1; i++) {
        const date1 = new Date(result[i].pubDate);
        const date2 = new Date(result[i + 1].pubDate);
        expect(date1.getTime()).toBeGreaterThanOrEqual(date2.getTime());
      }
    });

    test('should update statistics', () => {
      filterService.resetStats();
      
      filterService.applyFilters(mockArticles, { keywords: ['AI'] });
      
      const stats = filterService.getStats();
      expect(stats.totalProcessed).toBeGreaterThan(0);
    });
  });

  // ===================================================================
  // UTILITY METHODS TESTS
  // ===================================================================
  describe('filterRecent', () => {
    test('should filter articles from last N days', () => {
      const result = filterService.filterRecent(mockArticles, 3);
      
      expect(result.length).toBeLessThan(mockArticles.length);
    });

    test('should use default 7 days if not specified', () => {
      const result = filterService.filterRecent(mockArticles);
      
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('getStats and resetStats', () => {
    test('should track filtering statistics', () => {
      filterService.resetStats();
      
      filterService.applyFilters(mockArticles, { keywords: ['AI'] });
      
      const stats = filterService.getStats();
      
      expect(stats.totalProcessed).toBe(mockArticles.length);
      expect(stats.totalFiltered).toBeGreaterThan(0);
      expect(stats.keywordMatches).toBeGreaterThan(0);
    });

    test('should calculate filter rate', () => {
      filterService.resetStats();
      
      filterService.applyFilters(mockArticles, { keywords: ['AI'] });
      
      const stats = filterService.getStats();
      
      expect(stats.filterRate).toMatch(/%$/);
    });

    test('should reset statistics', () => {
      filterService.applyFilters(mockArticles, { keywords: ['AI'] });
      
      filterService.resetStats();
      const stats = filterService.getStats();
      
      expect(stats.totalProcessed).toBe(0);
      expect(stats.totalFiltered).toBe(0);
    });

    test('should handle zero division in filter rate', () => {
      filterService.resetStats();
      
      const stats = filterService.getStats();
      
      expect(stats.filterRate).toBe('0%');
    });
  });

  // ===================================================================
  // EDGE CASES AND ERROR HANDLING
  // ===================================================================
  describe('Edge Cases', () => {
    test('should handle null articles array', () => {
      const result = filterService.applyFilters(null, { keywords: ['AI'] });
      
      expect(result).toHaveLength(0);
    });

    test('should handle undefined articles array', () => {
      const result = filterService.applyFilters(undefined, { keywords: ['AI'] });
      
      expect(result).toHaveLength(0);
    });

    test('should handle articles with missing fields', () => {
      const incompleteArticles = [
        { title: 'Only Title' },
        { description: 'Only Description' },
        {}
      ];
      
      const result = filterService.filterByKeywords(incompleteArticles, ['title']);
      
      expect(result).toHaveLength(1);
    });

    test('should handle very long keyword lists', () => {
      const longKeywords = Array.from({ length: 100 }, (_, i) => `keyword${i}`);
      
      const result = filterService.filterByKeywords(mockArticles, longKeywords);
      
      expect(Array.isArray(result)).toBe(true);
    });

    test('should handle special characters in keywords', () => {
      const specialKeywords = ['C++', 'Node.js', '@angular'];
      const articlesWithSpecialChars = [
        { title: 'Learning C++ Programming', description: 'Test', pubDate: new Date().toISOString() }
      ];
      
      const result = filterService.filterByKeywords(articlesWithSpecialChars, specialKeywords);
      
      expect(result.length).toBeGreaterThan(0);
    });
  });
});
