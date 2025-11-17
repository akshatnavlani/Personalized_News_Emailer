/**
 * Unit Tests for Frontend Preferences Service
 */

import { describe, test, expect, beforeEach, vi } from 'vitest';
import * as preferencesService from '../../../../src/frontend/src/services/preferencesService';

// Mock fetch globally
global.fetch = vi.fn();

describe('Preferences Service - API Calls', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    vi.clearAllMocks();
    // Clear localStorage to prevent cached data from interfering with tests
    localStorage.clear();
  });

  describe('getCategories', () => {
    test('should fetch categories successfully', async () => {
      const mockCategories = ['business', 'technology', 'sports'];
      
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: mockCategories }),
      });

      const result = await preferencesService.getCategories();

      expect(result).toEqual(mockCategories);
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/user/categories',
        expect.objectContaining({
          method: 'GET',
        })
      );
    });

    test('should throw error on failed fetch', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({ success: false, error: 'Server error' }),
      });

      await expect(preferencesService.getCategories()).rejects.toThrow('Server error');
    });
  });

  describe('getUserPreferences', () => {
    test('should fetch user preferences successfully', async () => {
      const mockPreferences = {
        uid: 'user-123',
        categories: ['business', 'technology'],
        keywords: ['AI', 'startup'],
        frequency: 'daily',
      };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: mockPreferences }),
      });

      const result = await preferencesService.getUserPreferences('user-123');

      expect(result).toEqual(mockPreferences);
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/user/preferences/user-123',
        expect.objectContaining({
          method: 'GET',
        })
      );
    });

    test('should return null for 404 response', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ success: false, error: 'Not found' }),
      });

      const result = await preferencesService.getUserPreferences('user-123');

      expect(result).toBeNull();
    });

    test('should throw error if uid is not provided', async () => {
      await expect(preferencesService.getUserPreferences()).rejects.toThrow(
        'User ID is required'
      );
    });

    test('should throw error on server error', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ success: false, error: 'Internal server error' }),
      });

      await expect(preferencesService.getUserPreferences('user-123')).rejects.toThrow();
    });
  });

  describe('saveUserPreferences', () => {
    test('should save preferences successfully', async () => {
      const preferences = {
        categories: ['business', 'technology'],
        keywords: ['AI', 'startup'],
        frequency: 'daily',
      };

      const savedPreferences = { uid: 'user-123', ...preferences };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: savedPreferences }),
      });

      const result = await preferencesService.saveUserPreferences('user-123', preferences);

      expect(result).toEqual(savedPreferences);
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/user/preferences/user-123',
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify(preferences),
        })
      );
    });

    test('should throw error if uid is not provided', async () => {
      await expect(
        preferencesService.saveUserPreferences(null, {})
      ).rejects.toThrow('User ID is required');
    });

    test('should throw error if preferences is not an object', async () => {
      await expect(
        preferencesService.saveUserPreferences('user-123', null)
      ).rejects.toThrow('Preferences object is required');
    });
  });

  describe('updateUserPreferences', () => {
    test('should update preferences successfully', async () => {
      const updates = { frequency: 'weekly' };
      const updatedPreferences = {
        uid: 'user-123',
        categories: ['business'],
        frequency: 'weekly',
      };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: updatedPreferences }),
      });

      const result = await preferencesService.updateUserPreferences('user-123', updates);

      expect(result).toEqual(updatedPreferences);
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/user/preferences/user-123',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify(updates),
        })
      );
    });

    test('should throw error if uid is not provided', async () => {
      await expect(
        preferencesService.updateUserPreferences(null, {})
      ).rejects.toThrow('User ID is required');
    });
  });

  describe('subscribeUser', () => {
    test('should subscribe user successfully', async () => {
      const mockResponse = { uid: 'user-123', isSubscribed: true };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: mockResponse }),
      });

      const result = await preferencesService.subscribeUser('user-123');

      expect(result).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/user/subscribe/user-123',
        expect.objectContaining({
          method: 'POST',
        })
      );
    });
  });

  describe('unsubscribeUser', () => {
    test('should unsubscribe user successfully', async () => {
      const mockResponse = { uid: 'user-123', isSubscribed: false };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: mockResponse }),
      });

      const result = await preferencesService.unsubscribeUser('user-123');

      expect(result).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/user/unsubscribe/user-123',
        expect.objectContaining({
          method: 'DELETE',
        })
      );
    });
  });
});

describe('Preferences Service - Validation', () => {
  describe('validatePreferences', () => {
    test('should pass validation for valid preferences', () => {
      const preferences = {
        categories: ['business', 'technology'],
        keywords: ['AI', 'startup'],
        frequency: 'daily',
        deliveryTime: '08:00',
      };

      const result = preferencesService.validatePreferences(preferences);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should fail if categories is not an array', () => {
      const preferences = {
        categories: 'business',
      };

      const result = preferencesService.validatePreferences(preferences);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Categories must be an array');
    });

    test('should fail if categories is empty', () => {
      const preferences = {
        categories: [],
      };

      const result = preferencesService.validatePreferences(preferences);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('At least one category must be selected');
    });

    test('should fail if more than 12 categories', () => {
      const preferences = {
        categories: Array(13).fill('category'),
      };

      const result = preferencesService.validatePreferences(preferences);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Maximum 12 categories allowed');
    });

    test('should fail if more than 20 keywords', () => {
      const preferences = {
        categories: ['business'],
        keywords: Array(21).fill('keyword'),
      };

      const result = preferencesService.validatePreferences(preferences);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Maximum 20 keywords allowed');
    });

    test('should fail if keyword is too long', () => {
      const preferences = {
        categories: ['business'],
        keywords: ['a'.repeat(51)],
      };

      const result = preferencesService.validatePreferences(preferences);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Each keyword must be 50 characters or less');
    });

    test('should fail if frequency is invalid', () => {
      const preferences = {
        categories: ['business'],
        frequency: 'monthly',
      };

      const result = preferencesService.validatePreferences(preferences);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Frequency must be either "daily" or "weekly"');
    });

    test('should fail if delivery time format is invalid', () => {
      const preferences = {
        categories: ['business'],
        deliveryTime: '25:00',
      };

      const result = preferencesService.validatePreferences(preferences);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Delivery time must be in HH:MM format (00:00 to 23:59)');
    });
  });
});

describe('Preferences Service - Utilities', () => {
  describe('formatKeywords', () => {
    test('should format string keywords to array', () => {
      const result = preferencesService.formatKeywords('AI, startup, innovation');

      expect(result).toEqual(['AI', 'startup', 'innovation']);
    });

    test('should trim whitespace from keywords', () => {
      const result = preferencesService.formatKeywords('  AI  ,  startup  ');

      expect(result).toEqual(['AI', 'startup']);
    });

    test('should filter empty keywords', () => {
      const result = preferencesService.formatKeywords('AI,,startup,  ,innovation');

      expect(result).toEqual(['AI', 'startup', 'innovation']);
    });

    test('should handle array input', () => {
      const result = preferencesService.formatKeywords(['AI', 'startup', 'innovation']);

      expect(result).toEqual(['AI', 'startup', 'innovation']);
    });

    test('should return empty array for null/undefined', () => {
      expect(preferencesService.formatKeywords(null)).toEqual([]);
      expect(preferencesService.formatKeywords(undefined)).toEqual([]);
      expect(preferencesService.formatKeywords('')).toEqual([]);
    });
  });

  describe('parsePreferencesTimestamps', () => {
    test('should parse Firestore timestamps', () => {
      const preferences = {
        uid: 'user-123',
        categories: ['business'],
        createdAt: { _seconds: 1699545600, _nanoseconds: 0 },
        updatedAt: { _seconds: 1699545600, _nanoseconds: 0 },
      };

      const result = preferencesService.parsePreferencesTimestamps(preferences);

      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeInstanceOf(Date);
    });

    test('should handle null preferences', () => {
      const result = preferencesService.parsePreferencesTimestamps(null);

      expect(result).toBeNull();
    });

    test('should handle preferences without timestamps', () => {
      const preferences = {
        uid: 'user-123',
        categories: ['business'],
      };

      const result = preferencesService.parsePreferencesTimestamps(preferences);

      expect(result).toEqual(preferences);
    });

    test('should parse lastEmailSent timestamp', () => {
      const preferences = {
        uid: 'user-123',
        lastEmailSent: { _seconds: 1699545600, _nanoseconds: 0 },
      };

      const result = preferencesService.parsePreferencesTimestamps(preferences);

      expect(result.lastEmailSent).toBeInstanceOf(Date);
    });
  });
});
