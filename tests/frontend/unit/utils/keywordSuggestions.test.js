import { describe, it, expect } from 'vitest';
import {
  CATEGORY_KEYWORDS,
  getKeywordSuggestions,
  getCategoryKeywords,
  validateKeyword
} from '../../../../src/frontend/src/utils/keywordSuggestions';

describe('keywordSuggestions', () => {
  describe('CATEGORY_KEYWORDS', () => {
    it('should have keywords for all categories', () => {
      expect(CATEGORY_KEYWORDS).toBeDefined();
      expect(CATEGORY_KEYWORDS.business).toBeDefined();
      expect(CATEGORY_KEYWORDS.technology).toBeDefined();
      expect(CATEGORY_KEYWORDS.sports).toBeDefined();
    });
  });

  describe('getKeywordSuggestions', () => {
    it('should return empty array when no categories selected', () => {
      const result = getKeywordSuggestions([]);
      expect(result).toEqual([]);
    });

    it('should return empty array when categories is null', () => {
      const result = getKeywordSuggestions(null);
      expect(result).toEqual([]);
    });

    it('should return keywords for selected categories', () => {
      const result = getKeywordSuggestions(['business']);
      expect(result.length).toBeGreaterThan(0);
      expect(result.length).toBeLessThanOrEqual(8);
    });

    it('should respect maxSuggestions parameter', () => {
      const result = getKeywordSuggestions(['business'], 3);
      expect(result.length).toBeLessThanOrEqual(3);
    });

    it('should handle multiple categories', () => {
      const result = getKeywordSuggestions(['business', 'technology']);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle case-insensitive categories', () => {
      const result = getKeywordSuggestions(['BUSINESS']);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should return unique keywords', () => {
      const result = getKeywordSuggestions(['business', 'technology'], 20);
      const uniqueSet = new Set(result);
      expect(uniqueSet.size).toBe(result.length);
    });

    it('should handle invalid category', () => {
      const result = getKeywordSuggestions(['invalid-category']);
      expect(result).toEqual([]);
    });
  });

  describe('getCategoryKeywords', () => {
    it('should return keywords for valid category', () => {
      const result = getCategoryKeywords('business');
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should handle case-insensitive category', () => {
      const result = getCategoryKeywords('BUSINESS');
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
    });

    it('should return empty array for invalid category', () => {
      const result = getCategoryKeywords('invalid');
      expect(result).toEqual([]);
    });

    it('should return the same keywords as CATEGORY_KEYWORDS', () => {
      const category = 'technology';
      const result = getCategoryKeywords(category);
      expect(result).toEqual(CATEGORY_KEYWORDS[category]);
    });
  });

  describe('validateKeyword', () => {
    it('should validate a valid keyword', () => {
      const result = validateKeyword('test keyword');
      expect(result.valid).toBe(true);
      expect(result.keyword).toBe('test keyword');
      expect(result.error).toBeUndefined();
    });

    it('should trim whitespace from keyword', () => {
      const result = validateKeyword('  test  ');
      expect(result.valid).toBe(true);
      expect(result.keyword).toBe('test');
    });

    it('should reject empty keyword', () => {
      const result = validateKeyword('');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Keyword cannot be empty');
    });

    it('should reject whitespace-only keyword', () => {
      const result = validateKeyword('   ');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Keyword cannot be empty');
    });

    it('should reject keyword exceeding max length', () => {
      const longKeyword = 'a'.repeat(51);
      const result = validateKeyword(longKeyword);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('50 characters or less');
    });

    it('should respect custom max length', () => {
      const result = validateKeyword('test keyword', [], 5);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('5 characters or less');
    });

    it('should reject duplicate keyword', () => {
      const existing = ['test', 'keyword', 'example'];
      const result = validateKeyword('test', existing);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('This keyword already exists');
    });

    it('should reject duplicate keyword (case-insensitive)', () => {
      const existing = ['test', 'keyword', 'example'];
      const result = validateKeyword('TEST', existing);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('This keyword already exists');
    });

    it('should accept keyword not in existing list', () => {
      const existing = ['test', 'keyword', 'example'];
      const result = validateKeyword('new keyword', existing);
      expect(result.valid).toBe(true);
      expect(result.keyword).toBe('new keyword');
    });

    it('should handle empty existing keywords array', () => {
      const result = validateKeyword('test', []);
      expect(result.valid).toBe(true);
      expect(result.keyword).toBe('test');
    });

    it('should handle no existing keywords parameter', () => {
      const result = validateKeyword('test');
      expect(result.valid).toBe(true);
      expect(result.keyword).toBe('test');
    });
  });
});
