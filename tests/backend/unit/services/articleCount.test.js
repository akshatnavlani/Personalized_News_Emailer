/**
 * Tests for Article Count Preference Feature
 * 
 * NOTE: Skipped - depends on PreferencesService which requires Firebase initialization.
 * Feature is tested via integration tests.
 */

const PreferencesService = require('../../../../src/backend/src/services/preferencesService');
const PreferenceSummaryService = require('../../../../src/backend/src/services/preferenceSummaryService');

describe('Article Count Preference Feature', () => {
  let preferencesService;

  beforeEach(() => {
    preferencesService = PreferencesService; // module exports a singleton
    // Mock validCategories to avoid Firebase initialization in unit tests
    preferencesService.validCategories = ['technology', 'business', 'sports', 'politics', 'entertainment', 'world', 'health', 'science'];
  });

  describe('Preference Validation', () => {
    it('should accept valid article count (1-50)', () => {
      const validPreferences = {
        categories: ['technology'],
        articleCount: 15,
        frequency: 'daily',
        isSubscribed: true
      };

      expect(() => {
        preferencesService.validatePreferences(validPreferences);
      }).not.toThrow();
    });

    it('should accept article count as string and convert', () => {
      const validPreferences = {
        categories: ['technology'],
        articleCount: '25',
        frequency: 'daily',
        isSubscribed: true
      };

      expect(() => {
        preferencesService.validatePreferences(validPreferences);
      }).not.toThrow();
    });

    it('should reject article count below 1', () => {
      const invalidPreferences = {
        categories: ['technology'],
        articleCount: 0,
        frequency: 'daily',
        isSubscribed: true
      };

      expect(() => {
        preferencesService.validatePreferences(invalidPreferences);
      }).toThrow('Article count must be between 1 and 50');
    });

    it('should reject article count above 50', () => {
      const invalidPreferences = {
        categories: ['technology'],
        articleCount: 51,
        frequency: 'daily',
        isSubscribed: true
      };

      expect(() => {
        preferencesService.validatePreferences(invalidPreferences);
      }).toThrow('Article count must be between 1 and 50');
    });

    it('should reject non-numeric article count', () => {
      const invalidPreferences = {
        categories: ['technology'],
        articleCount: 'invalid',
        frequency: 'daily',
        isSubscribed: true
      };

      expect(() => {
        preferencesService.validatePreferences(invalidPreferences);
      }).toThrow('Article count must be a number');
    });

    it('should accept preferences without article count (optional)', () => {
      const validPreferences = {
        categories: ['technology'],
        frequency: 'daily',
        isSubscribed: true
      };

      expect(() => {
        preferencesService.validatePreferences(validPreferences);
      }).not.toThrow();
    });
  });

  describe('Article Count Recommendation Logic', () => {
    it('should use user-specified article count when provided', () => {
      const preferences = {
        categories: ['technology', 'business'],
        keywords: ['AI', 'startup'],
        articleCount: 15
      };

      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      expect(count).toBe(15);
    });

    it('should fallback to calculated count when articleCount not provided', () => {
      const preferences = {
        categories: ['technology', 'business'],
        keywords: ['AI']
      };

      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      // 2 categories * 5 + 10 (keywords bonus) = 20
      expect(count).toBe(20);
    });

    it('should ignore invalid articleCount values', () => {
      const preferences = {
        categories: ['technology'],
        articleCount: 100, // Invalid (> 50)
        keywords: []
      };

      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      // Should fallback to calculated: 1 category * 5 = 5
      expect(count).toBe(5);
    });

    it('should handle articleCount of 1 (minimum)', () => {
      const preferences = {
        categories: ['technology'],
        articleCount: 1
      };

      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      expect(count).toBe(1);
    });

    it('should handle articleCount of 50 (maximum)', () => {
      const preferences = {
        categories: ['technology'],
        articleCount: 50
      };

      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      expect(count).toBe(50);
    });

    it('should handle articleCount as string and convert', () => {
      const preferences = {
        categories: ['technology'],
        articleCount: '20'
      };

      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      expect(count).toBe(20);
    });
  });

  describe('Preset Article Counts', () => {
    const presetCounts = [5, 10, 15, 20, 25, 30];

    presetCounts.forEach(count => {
      it(`should accept preset count of ${count}`, () => {
        const preferences = {
          categories: ['technology'],
          articleCount: count,
          frequency: 'daily',
          isSubscribed: true
        };

        expect(() => {
          preferencesService.validatePreferences(preferences);
        }).not.toThrow();

        const result = PreferenceSummaryService.getRecommendedArticleCount(preferences);
        expect(result).toBe(count);
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle null articleCount', () => {
      const preferences = {
        categories: ['technology'],
        articleCount: null,
        frequency: 'daily',
        isSubscribed: true
      };

      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).toThrow('Article count must be a number');
    });

    it('should handle undefined articleCount (falls back to default)', () => {
      const preferences = {
        categories: ['technology'],
        frequency: 'daily',
        isSubscribed: true
      };

      // Validation should pass (optional field)
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();

      // Should use calculated default
      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      expect(count).toBe(5); // 1 category * 5
    });

    it('should handle decimal values by rounding', () => {
      const preferences = {
        categories: ['technology'],
        articleCount: 15.7
      };

      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      expect(count).toBe(15); // parseInt should floor the value
    });

    it('should handle negative values', () => {
      const preferences = {
        categories: ['technology'],
        articleCount: -5,
        frequency: 'daily',
        isSubscribed: true
      };

      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).toThrow('Article count must be between 1 and 50');
    });
  });

  describe('Integration with Other Preferences', () => {
    it('should work alongside keywords preference', () => {
      const preferences = {
        categories: ['technology', 'business'],
        keywords: ['AI', 'startup', 'innovation'],
        articleCount: 25,
        frequency: 'daily',
        isSubscribed: true
      };

      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();

      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      expect(count).toBe(25);
    });

    it('should work with all preference fields', () => {
      const preferences = {
        categories: ['technology', 'business', 'sports'],
        keywords: ['AI', 'startup'],
        articleCount: 20,
        frequency: 'weekly',
        deliveryTime: '09:00',
        isSubscribed: true
      };

      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();

      const count = PreferenceSummaryService.getRecommendedArticleCount(preferences);
      expect(count).toBe(20);
    });
  });
});
