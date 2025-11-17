/**
 * Integration Tests for PreferenceSummaryService
 * Tests uncovered branches to improve coverage
 */

const {
  formatCategoryName,
  generatePreferenceSummary,
  generatePlainTextSummary,
  generatePreferenceFooter,
  generateWelcomeMessage,
  getRecommendedArticleCount,
  validatePreferencesForEmail
} = require('../../../src/backend/src/services/preferenceSummaryService');

describe('PreferenceSummaryService - Integration Tests', () => {
  describe('formatCategoryName - Branch Coverage', () => {
    test('should return empty string for null', () => {
      expect(formatCategoryName(null)).toBe('');
    });

    test('should return empty string for undefined', () => {
      expect(formatCategoryName(undefined)).toBe('');
    });

    test('should return empty string for empty string', () => {
      expect(formatCategoryName('')).toBe('');
    });

    test('should capitalize single word', () => {
      expect(formatCategoryName('technology')).toBe('Technology');
    });

    test('should handle hyphenated categories', () => {
      expect(formatCategoryName('climate-change')).toBe('Climate Change');
    });

    test('should handle underscore-separated categories', () => {
      expect(formatCategoryName('world_news')).toBe('World News');
    });

    test('should handle mixed separators', () => {
      expect(formatCategoryName('sports-and_entertainment')).toBe('Sports And Entertainment');
    });
  });

  describe('generatePreferenceSummary - Branch Coverage', () => {
    test('should return empty string when preferences is null', () => {
      expect(generatePreferenceSummary(null)).toBe('');
    });

    test('should return empty string when preferences is undefined', () => {
      expect(generatePreferenceSummary(undefined)).toBe('');
    });

    test('should generate summary with only categories', () => {
      const preferences = {
        categories: ['technology', 'sports']
      };
      const result = generatePreferenceSummary(preferences);
      expect(result).toContain('Technology, Sports');
      expect(result).toContain('<strong>Categories:</strong>');
    });

    test('should generate summary with categories and keywords', () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['AI', 'blockchain']
      };
      const result = generatePreferenceSummary(preferences);
      expect(result).toContain('Technology');
      expect(result).toContain('AI, blockchain');
      expect(result).toContain('<strong>Keywords:</strong>');
    });

    test('should truncate keywords when more than 5', () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['AI', 'blockchain', 'cloud', 'IoT', '5G', 'quantum', 'robotics']
      };
      const result = generatePreferenceSummary(preferences);
      expect(result).toContain('AI, blockchain, cloud, IoT, 5G');
      expect(result).toContain('(+2 more)');
    });

    test('should not show +more when exactly 5 keywords', () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['AI', 'blockchain', 'cloud', 'IoT', '5G']
      };
      const result = generatePreferenceSummary(preferences);
      expect(result).toContain('AI, blockchain, cloud, IoT, 5G');
      expect(result).not.toContain('more');
    });

    test('should include frequency when daily', () => {
      const preferences = {
        categories: ['technology'],
        frequency: 'daily'
      };
      const result = generatePreferenceSummary(preferences);
      expect(result).toContain('Daily');
      expect(result).toContain('<strong>Frequency:</strong>');
    });

    test('should include frequency when weekly', () => {
      const preferences = {
        categories: ['technology'],
        frequency: 'weekly'
      };
      const result = generatePreferenceSummary(preferences);
      expect(result).toContain('Weekly');
    });

    test('should show "As scheduled" for other frequencies', () => {
      const preferences = {
        categories: ['technology'],
        frequency: 'custom'
      };
      const result = generatePreferenceSummary(preferences);
      expect(result).toContain('As scheduled');
    });

    test('should handle empty categories array', () => {
      const preferences = {
        categories: []
      };
      const result = generatePreferenceSummary(preferences);
      expect(result).toBe('');
    });

    test('should handle keywords not being an array', () => {
      const preferences = {
        categories: ['technology'],
        keywords: 'not-an-array'
      };
      const result = generatePreferenceSummary(preferences);
      expect(result).not.toContain('<strong>Keywords:</strong>');
    });

    test('should handle empty keywords array', () => {
      const preferences = {
        categories: ['technology'],
        keywords: []
      };
      const result = generatePreferenceSummary(preferences);
      expect(result).not.toContain('<strong>Keywords:</strong>');
    });
  });

  describe('generatePlainTextSummary - Branch Coverage', () => {
    test('should return empty string when preferences is null', () => {
      expect(generatePlainTextSummary(null)).toBe('');
    });

    test('should return empty string when preferences is undefined', () => {
      expect(generatePlainTextSummary(undefined)).toBe('');
    });

    test('should generate plain text with categories', () => {
      const preferences = {
        categories: ['technology', 'sports']
      };
      const result = generatePlainTextSummary(preferences);
      expect(result).toContain('Categories: Technology, Sports');
    });

    test('should generate plain text with keywords', () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['AI', 'blockchain']
      };
      const result = generatePlainTextSummary(preferences);
      expect(result).toContain('Keywords: AI, blockchain');
    });

    test('should truncate keywords in plain text when more than 5', () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['AI', 'blockchain', 'cloud', 'IoT', '5G', 'quantum']
      };
      const result = generatePlainTextSummary(preferences);
      expect(result).toContain('(+1 more)');
    });

    test('should include frequency in plain text', () => {
      const preferences = {
        categories: ['technology'],
        frequency: 'daily'
      };
      const result = generatePlainTextSummary(preferences);
      expect(result).toContain('Frequency: Daily');
    });

    test('should separate with pipes in plain text', () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['AI'],
        frequency: 'daily'
      };
      const result = generatePlainTextSummary(preferences);
      expect(result).toContain('|');
    });
  });

  describe('generateWelcomeMessage - Branch Coverage', () => {
    test('should include keyword count when keywords present', () => {
      const preferences = {
        keywords: ['AI', 'blockchain', 'cloud']
      };
      const result = generateWelcomeMessage(preferences);
      expect(result).toContain('3 keywords');
      expect(result).toContain('🔍');
    });

    test('should show singular "keyword" when only one', () => {
      const preferences = {
        keywords: ['AI']
      };
      const result = generateWelcomeMessage(preferences);
      expect(result).toContain('1 keyword');
      expect(result).not.toContain('keywords');
    });

    test('should not show keyword message when keywords is empty array', () => {
      const preferences = {
        keywords: []
      };
      const result = generateWelcomeMessage(preferences);
      expect(result).not.toContain('keyword');
    });

    test('should not show keyword message when keywords is not an array', () => {
      const preferences = {
        keywords: 'not-an-array'
      };
      const result = generateWelcomeMessage(preferences);
      expect(result).not.toContain('keyword');
    });

    test('should always show base message', () => {
      const preferences = {};
      const result = generateWelcomeMessage(preferences);
      expect(result).toContain('Based on your preferences');
    });
  });

  describe('getRecommendedArticleCount - Branch Coverage', () => {
    test('should return 5 when preferences is null', () => {
      expect(getRecommendedArticleCount(null)).toBe(5);
    });

    test('should return 5 when preferences is undefined', () => {
      expect(getRecommendedArticleCount(undefined)).toBe(5);
    });

    test('should use articleCount preference when valid', () => {
      const preferences = {
        articleCount: 15,
        categories: ['technology']
      };
      expect(getRecommendedArticleCount(preferences)).toBe(15);
    });

    test('should use articleCount when string number', () => {
      const preferences = {
        articleCount: '20',
        categories: ['technology']
      };
      expect(getRecommendedArticleCount(preferences)).toBe(20);
    });

    test('should not use articleCount when below 1', () => {
      const preferences = {
        articleCount: 0,
        categories: ['technology']
      };
      // Should calculate based on categories instead
      expect(getRecommendedArticleCount(preferences)).toBe(5);
    });

    test('should not use articleCount when above 50', () => {
      const preferences = {
        articleCount: 100,
        categories: ['technology']
      };
      // Should calculate based on categories instead
      expect(getRecommendedArticleCount(preferences)).toBe(5);
    });

    test('should not use articleCount when NaN', () => {
      const preferences = {
        articleCount: 'invalid',
        categories: ['technology']
      };
      // Should calculate based on categories instead
      expect(getRecommendedArticleCount(preferences)).toBe(5);
    });

    test('should return 5 when no categories', () => {
      const preferences = {
        categories: []
      };
      expect(getRecommendedArticleCount(preferences)).toBe(5);
    });

    test('should calculate based on category count', () => {
      const preferences = {
        categories: ['technology', 'sports', 'business']
      };
      // 3 categories * 5 = 15
      expect(getRecommendedArticleCount(preferences)).toBe(15);
    });

    test('should cap at 20 for many categories without keywords', () => {
      const preferences = {
        categories: ['tech', 'sports', 'business', 'health', 'science']
      };
      // 5 * 5 = 25, but capped at 20
      expect(getRecommendedArticleCount(preferences)).toBe(20);
    });

    test('should add 10 when keywords are present', () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['AI', 'blockchain']
      };
      // 1 * 5 = 5, + 10 for keywords = 15
      expect(getRecommendedArticleCount(preferences)).toBe(15);
    });

    test('should cap at 30 when keywords present', () => {
      const preferences = {
        categories: ['tech', 'sports', 'business', 'health', 'science'],
        keywords: ['AI']
      };
      // 5 * 5 = 25, + 10 = 35, but capped at 30
      expect(getRecommendedArticleCount(preferences)).toBe(30);
    });

    test('should not add 10 when keywords is empty array', () => {
      const preferences = {
        categories: ['technology'],
        keywords: []
      };
      expect(getRecommendedArticleCount(preferences)).toBe(5);
    });

    test('should not add 10 when keywords is not an array', () => {
      const preferences = {
        categories: ['technology'],
        keywords: 'not-array'
      };
      expect(getRecommendedArticleCount(preferences)).toBe(5);
    });
  });

  describe('validatePreferencesForEmail - Branch Coverage', () => {
    test('should fail when preferences is null', () => {
      const result = validatePreferencesForEmail(null);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Preferences object is missing');
    });

    test('should fail when preferences is undefined', () => {
      const result = validatePreferencesForEmail(undefined);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Preferences object is missing');
    });

    test('should fail when categories is not an array', () => {
      const preferences = {
        categories: 'not-array'
      };
      const result = validatePreferencesForEmail(preferences);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('At least one category is required');
    });

    test('should fail when categories array is empty', () => {
      const preferences = {
        categories: []
      };
      const result = validatePreferencesForEmail(preferences);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('At least one category is required');
    });

    test('should fail when user is not subscribed', () => {
      const preferences = {
        categories: ['technology'],
        isSubscribed: false
      };
      const result = validatePreferencesForEmail(preferences);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('User is not subscribed to emails');
    });

    test('should pass when isSubscribed is true', () => {
      const preferences = {
        categories: ['technology'],
        isSubscribed: true
      };
      const result = validatePreferencesForEmail(preferences);
      expect(result.isValid).toBe(true);
    });

    test('should fail when frequency is invalid', () => {
      const preferences = {
        categories: ['technology'],
        frequency: 'hourly'
      };
      const result = validatePreferencesForEmail(preferences);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Frequency must be "daily" or "weekly"');
    });

    test('should pass when frequency is daily', () => {
      const preferences = {
        categories: ['technology'],
        frequency: 'daily'
      };
      const result = validatePreferencesForEmail(preferences);
      expect(result.isValid).toBe(true);
    });

    test('should pass when frequency is weekly', () => {
      const preferences = {
        categories: ['technology'],
        frequency: 'weekly'
      };
      const result = validatePreferencesForEmail(preferences);
      expect(result.isValid).toBe(true);
    });

    test('should fail when keywords is not an array', () => {
      const preferences = {
        categories: ['technology'],
        keywords: 'not-array'
      };
      const result = validatePreferencesForEmail(preferences);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Keywords must be an array');
    });

    test('should fail when more than 20 keywords', () => {
      const preferences = {
        categories: ['technology'],
        keywords: Array(21).fill('keyword')
      };
      const result = validatePreferencesForEmail(preferences);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Maximum 20 keywords allowed');
    });

    test('should pass with exactly 20 keywords', () => {
      const preferences = {
        categories: ['technology'],
        keywords: Array(20).fill('keyword')
      };
      const result = validatePreferencesForEmail(preferences);
      expect(result.isValid).toBe(true);
    });

    test('should fail when keyword is too long', () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['a'.repeat(51)]
      };
      const result = validatePreferencesForEmail(preferences);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Each keyword must be 50 characters or less');
    });

    test('should pass when keyword is exactly 50 characters', () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['a'.repeat(50)]
      };
      const result = validatePreferencesForEmail(preferences);
      expect(result.isValid).toBe(true);
    });

    test('should accumulate multiple errors', () => {
      const preferences = {
        categories: [],
        isSubscribed: false,
        frequency: 'invalid',
        keywords: 'not-array'
      };
      const result = validatePreferencesForEmail(preferences);
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(1);
    });

    test('should pass valid preferences', () => {
      const preferences = {
        categories: ['technology', 'sports'],
        isSubscribed: true,
        frequency: 'daily',
        keywords: ['AI', 'blockchain']
      };
      const result = validatePreferencesForEmail(preferences);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('generatePreferenceFooter - Branch Coverage', () => {
    test('should generate footer with default unsubscribe URL', () => {
      const preferences = {
        categories: ['technology']
      };
      const result = generatePreferenceFooter(preferences);
      expect(result).toContain('href="#"');
    });

    test('should generate footer with custom unsubscribe URL', () => {
      const preferences = {
        categories: ['technology']
      };
      const result = generatePreferenceFooter(preferences, 'https://example.com/unsubscribe');
      expect(result).toContain('href="https://example.com/unsubscribe"');
    });

    test('should include preference summary in footer', () => {
      const preferences = {
        categories: ['technology'],
        keywords: ['AI']
      };
      const result = generatePreferenceFooter(preferences);
      expect(result).toContain('Technology');
      expect(result).toContain('AI');
    });
  });
});
