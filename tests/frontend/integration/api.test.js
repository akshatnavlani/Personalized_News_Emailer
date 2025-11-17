/**
 * Frontend API Integration Tests
 * 
 * Tests the integration between frontend services and backend API endpoints
 * Uses MSW (Mock Service Worker) to mock API responses
 */

import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import * as newsService from '../../../src/frontend/src/services/newsService';
import * as preferencesService from '../../../src/frontend/src/services/preferencesService';
import * as adminAPI from '../../../src/frontend/src/services/adminAPI';

// Mock API base URLs
const NEWS_API_BASE = 'http://localhost:3000/api/news';
const PREFERENCES_API_BASE = 'http://localhost:3000';

// Setup MSW server
const server = setupServer();

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'warn' });
});

afterEach(() => {
  server.resetHandlers();
  // Clear localStorage to prevent cached data from interfering with tests
  localStorage.clear();
});

afterAll(() => {
  server.close();
});

describe('News Service Integration Tests', () => {
  describe('getCategories', () => {
    it('should fetch categories successfully', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/categories`, () => {
          return HttpResponse.json({
            success: true,
            categories: ['technology', 'business', 'sports'],
            count: 3
          });
        })
      );

      const result = await newsService.getCategories();
      expect(result.success).toBe(true);
      expect(result.categories).toHaveLength(3);
      expect(result.count).toBe(3);
    });

    it('should handle categories fetch error', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/categories`, () => {
          return HttpResponse.json(
            { error: 'Failed to fetch categories' },
            { status: 500 }
          );
        })
      );

      await expect(newsService.getCategories()).rejects.toThrow('Failed to fetch categories');
    });
  });

  describe('getLatestArticles', () => {
    it('should fetch latest articles without limit', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/latest`, () => {
          return HttpResponse.json({
            success: true,
            articles: [
              { id: 1, title: 'Article 1', category: 'technology' },
              { id: 2, title: 'Article 2', category: 'business' }
            ]
          });
        })
      );

      const result = await newsService.getLatestArticles();
      expect(result.success).toBe(true);
      expect(result.articles).toHaveLength(2);
    });

    it('should fetch latest articles with limit', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/latest`, ({ request }) => {
          const url = new URL(request.url);
          const limit = url.searchParams.get('limit');
          expect(limit).toBe('10');
          
          return HttpResponse.json({
            success: true,
            articles: Array(10).fill(null).map((_, i) => ({
              id: i + 1,
              title: `Article ${i + 1}`
            }))
          });
        })
      );

      const result = await newsService.getLatestArticles({ limit: 10 });
      expect(result.articles).toHaveLength(10);
    });

    it('should handle latest articles fetch error', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/latest`, () => {
          return HttpResponse.json(
            { error: 'Service unavailable' },
            { status: 503 }
          );
        })
      );

      await expect(newsService.getLatestArticles()).rejects.toThrow();
    });
  });

  describe('getArticlesByCategory', () => {
    it('should fetch articles by category', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/technology`, () => {
          return HttpResponse.json({
            success: true,
            category: 'technology',
            articles: [
              { id: 1, title: 'Tech News 1' },
              { id: 2, title: 'Tech News 2' }
            ]
          });
        })
      );

      const result = await newsService.getArticlesByCategory('technology');
      expect(result.success).toBe(true);
      expect(result.category).toBe('technology');
      expect(result.articles).toHaveLength(2);
    });

    it('should throw error when category is missing', async () => {
      await expect(newsService.getArticlesByCategory('')).rejects.toThrow('Category is required');
    });

    it('should fetch articles with limit and source options', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/business`, ({ request }) => {
          const url = new URL(request.url);
          expect(url.searchParams.get('limit')).toBe('5');
          expect(url.searchParams.get('source')).toBe('rss');
          
          return HttpResponse.json({
            success: true,
            articles: Array(5).fill(null).map((_, i) => ({ id: i + 1 }))
          });
        })
      );

      const result = await newsService.getArticlesByCategory('business', { limit: 5, source: 'rss' });
      expect(result.articles).toHaveLength(5);
    });

    it('should handle 404 for invalid category', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/invalid`, () => {
          return HttpResponse.json(
            { error: 'Category not found' },
            { status: 404 }
          );
        })
      );

      await expect(newsService.getArticlesByCategory('invalid')).rejects.toThrow('Category not found');
    });
  });

  describe('getMultipleCategories', () => {
    it('should fetch multiple categories', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/multiple/fetch`, ({ request }) => {
          const url = new URL(request.url);
          const categories = url.searchParams.get('categories');
          expect(categories).toBe('technology,business');
          
          return HttpResponse.json({
            success: true,
            results: {
              technology: [{ id: 1, title: 'Tech Article' }],
              business: [{ id: 2, title: 'Business Article' }]
            }
          });
        })
      );

      const result = await newsService.getMultipleCategories(['technology', 'business']);
      expect(result.success).toBe(true);
      expect(result.results).toHaveProperty('technology');
      expect(result.results).toHaveProperty('business');
    });

    it('should throw error for empty categories array', async () => {
      await expect(newsService.getMultipleCategories([])).rejects.toThrow('At least one category is required');
    });

    it('should fetch multiple categories with limit', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/multiple/fetch`, ({ request }) => {
          const url = new URL(request.url);
          expect(url.searchParams.get('limit')).toBe('3');
          
          return HttpResponse.json({
            success: true,
            results: {}
          });
        })
      );

      await newsService.getMultipleCategories(['tech'], { limit: 3 });
    });
  });

  describe('getRecentArticles', () => {
    it('should fetch recent articles with default options', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/recent`, () => {
          return HttpResponse.json({
            success: true,
            articles: [{ id: 1, title: 'Recent Article' }],
            timeRange: '24 hours'
          });
        })
      );

      const result = await newsService.getRecentArticles();
      expect(result.success).toBe(true);
      expect(result.articles).toBeDefined();
    });

    it('should fetch recent articles with custom hours', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/recent`, ({ request }) => {
          const url = new URL(request.url);
          expect(url.searchParams.get('hours')).toBe('48');
          
          return HttpResponse.json({
            success: true,
            articles: []
          });
        })
      );

      await newsService.getRecentArticles({ hours: 48 });
    });

    it('should fetch recent articles with category filter', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/recent`, ({ request }) => {
          const url = new URL(request.url);
          expect(url.searchParams.get('category')).toBe('sports');
          expect(url.searchParams.get('limit')).toBe('20');
          
          return HttpResponse.json({
            success: true,
            articles: []
          });
        })
      );

      await newsService.getRecentArticles({ category: 'sports', limit: 20 });
    });
  });

  describe('getArticlesByDateRange', () => {
    it('should fetch articles by date range', async () => {
      const start = '2024-01-01T00:00:00Z';
      const end = '2024-01-31T23:59:59Z';

      server.use(
        http.get(`${NEWS_API_BASE}/range`, ({ request }) => {
          const url = new URL(request.url);
          expect(url.searchParams.get('start')).toBe(start);
          expect(url.searchParams.get('end')).toBe(end);
          
          return HttpResponse.json({
            success: true,
            articles: [{ id: 1, title: 'January Article' }]
          });
        })
      );

      const result = await newsService.getArticlesByDateRange({ start, end });
      expect(result.success).toBe(true);
    });

    it('should throw error when start date is missing', async () => {
      await expect(
        newsService.getArticlesByDateRange({ end: '2024-01-31' })
      ).rejects.toThrow('Both start and end dates are required');
    });

    it('should throw error when end date is missing', async () => {
      await expect(
        newsService.getArticlesByDateRange({ start: '2024-01-01' })
      ).rejects.toThrow('Both start and end dates are required');
    });

    it('should handle Date objects', async () => {
      const start = new Date('2024-01-01');
      const end = new Date('2024-01-31');

      server.use(
        http.get(`${NEWS_API_BASE}/range`, ({ request }) => {
          const url = new URL(request.url);
          expect(url.searchParams.get('start')).toBe(start.toISOString());
          expect(url.searchParams.get('end')).toBe(end.toISOString());
          
          return HttpResponse.json({ success: true, articles: [] });
        })
      );

      await newsService.getArticlesByDateRange({ start, end });
    });

    it('should include category and limit parameters', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/range`, ({ request }) => {
          const url = new URL(request.url);
          expect(url.searchParams.get('category')).toBe('technology');
          expect(url.searchParams.get('limit')).toBe('50');
          
          return HttpResponse.json({ success: true, articles: [] });
        })
      );

      await newsService.getArticlesByDateRange({
        start: '2024-01-01',
        end: '2024-01-31',
        category: 'technology',
        limit: 50
      });
    });
  });

  describe('Cache Operations', () => {
    it('should get cache stats', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/cache/stats`, () => {
          return HttpResponse.json({
            success: true,
            stats: {
              hitRate: 0.85,
              size: 150,
              maxSize: 500
            }
          });
        })
      );

      const result = await newsService.getCacheStats();
      expect(result.success).toBe(true);
      expect(result.stats).toHaveProperty('hitRate');
      expect(result.stats).toHaveProperty('size');
    });

    it('should clear cache', async () => {
      server.use(
        http.post(`${NEWS_API_BASE}/cache/clear`, () => {
          return HttpResponse.json({
            success: true,
            message: 'Cache cleared successfully'
          });
        })
      );

      const result = await newsService.clearCache();
      expect(result.success).toBe(true);
      expect(result.message).toContain('cleared');
    });

    it('should handle cache clear error', async () => {
      server.use(
        http.post(`${NEWS_API_BASE}/cache/clear`, () => {
          return HttpResponse.json(
            { error: 'Cache clear failed' },
            { status: 500 }
          );
        })
      );

      await expect(newsService.clearCache()).rejects.toThrow();
    });
  });

  describe('Database Operations', () => {
    it('should get database stats', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/database/stats`, () => {
          return HttpResponse.json({
            success: true,
            stats: {
              totalArticles: 1000,
              byCategory: {
                technology: 300,
                business: 400,
                sports: 300
              }
            }
          });
        })
      );

      const result = await newsService.getDatabaseStats();
      expect(result.success).toBe(true);
      expect(result.stats.totalArticles).toBe(1000);
    });

    it('should cleanup database', async () => {
      server.use(
        http.post(`${NEWS_API_BASE}/database/cleanup`, () => {
          return HttpResponse.json({
            success: true,
            deleted: 50,
            message: 'Cleanup completed'
          });
        })
      );

      const result = await newsService.cleanupDatabase();
      expect(result.success).toBe(true);
      expect(result.deleted).toBe(50);
    });
  });

  describe('Utility Functions', () => {
    describe('formatArticleDate', () => {
      it('should format date as "Just now" for very recent articles', () => {
        const now = new Date();
        const result = newsService.formatArticleDate(now.toISOString());
        expect(result).toBe('Just now');
      });

      it('should format date as minutes ago', () => {
        const date = new Date(Date.now() - 30 * 60 * 1000); // 30 minutes ago
        const result = newsService.formatArticleDate(date.toISOString());
        expect(result).toBe('30 minutes ago');
      });

      it('should format date as hours ago', () => {
        const date = new Date(Date.now() - 5 * 60 * 60 * 1000); // 5 hours ago
        const result = newsService.formatArticleDate(date.toISOString());
        expect(result).toBe('5 hours ago');
      });

      it('should format date as days ago', () => {
        const date = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000); // 3 days ago
        const result = newsService.formatArticleDate(date.toISOString());
        expect(result).toBe('3 days ago');
      });

      it('should format old dates as locale string', () => {
        const date = new Date('2024-01-01');
        const result = newsService.formatArticleDate(date.toISOString());
        expect(result).toContain('2024');
      });

      it('should handle singular minute', () => {
        const date = new Date(Date.now() - 60 * 1000); // 1 minute ago
        const result = newsService.formatArticleDate(date.toISOString());
        expect(result).toBe('1 minute ago');
      });

      it('should handle singular hour', () => {
        const date = new Date(Date.now() - 60 * 60 * 1000); // 1 hour ago
        const result = newsService.formatArticleDate(date.toISOString());
        expect(result).toBe('1 hour ago');
      });

      it('should handle singular day', () => {
        const date = new Date(Date.now() - 24 * 60 * 60 * 1000); // 1 day ago
        const result = newsService.formatArticleDate(date.toISOString());
        expect(result).toBe('1 day ago');
      });
    });

    describe('getArticleSource', () => {
      it('should return article source', () => {
        const result = newsService.getArticleSource({ source: 'database' });
        expect(result).toBe('database');
      });

      it('should return unknown for articles without source', () => {
        const result = newsService.getArticleSource({});
        expect(result).toBe('unknown');
      });
    });

    describe('validateDateRange', () => {
      it('should validate correct date range', () => {
        const start = new Date('2024-01-01');
        const end = new Date('2024-01-31');
        const result = newsService.validateDateRange(start, end);
        expect(result.isValid).toBe(true);
      });

      it('should reject missing start date', () => {
        const result = newsService.validateDateRange(null, new Date());
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('Both start and end dates are required');
      });

      it('should reject missing end date', () => {
        const result = newsService.validateDateRange(new Date(), null);
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('Both start and end dates are required');
      });

      it('should reject invalid start date', () => {
        const result = newsService.validateDateRange('invalid', new Date());
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('Invalid start date');
      });

      it('should reject invalid end date', () => {
        const result = newsService.validateDateRange(new Date(), 'invalid');
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('Invalid end date');
      });

      it('should reject when start date is after end date', () => {
        const start = new Date('2024-12-31');
        const end = new Date('2024-01-01');
        const result = newsService.validateDateRange(start, end);
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('Start date must be before end date');
      });

      it('should reject when start date equals end date', () => {
        const date = new Date('2024-01-01');
        const result = newsService.validateDateRange(date, date);
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('Start date must be before end date');
      });
    });

    describe('validateHours', () => {
      it('should validate correct hours', () => {
        const result = newsService.validateHours(24);
        expect(result.isValid).toBe(true);
      });

      it('should validate hours as string', () => {
        const result = newsService.validateHours('48');
        expect(result.isValid).toBe(true);
      });

      it('should reject non-numeric hours', () => {
        const result = newsService.validateHours('abc');
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('Hours must be a number');
      });

      it('should reject hours less than 1', () => {
        const result = newsService.validateHours(0);
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('Hours must be between 1 and 168 (7 days)');
      });

      it('should reject hours greater than 168', () => {
        const result = newsService.validateHours(169);
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('Hours must be between 1 and 168 (7 days)');
      });

      it('should accept boundary value 1', () => {
        const result = newsService.validateHours(1);
        expect(result.isValid).toBe(true);
      });

      it('should accept boundary value 168', () => {
        const result = newsService.validateHours(168);
        expect(result.isValid).toBe(true);
      });
    });
  });
});

describe('Preferences Service Integration Tests', () => {
  describe('getCategories', () => {
    it('should fetch available categories', async () => {
      server.use(
        http.get(`${PREFERENCES_API_BASE}/api/user/categories`, () => {
          return HttpResponse.json({
            success: true,
            data: ['technology', 'business', 'sports', 'entertainment']
          });
        })
      );

      const result = await preferencesService.getCategories();
      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(4);
    });

    it('should handle categories fetch error', async () => {
      server.use(
        http.get(`${PREFERENCES_API_BASE}/api/user/categories`, () => {
          return HttpResponse.json(
            { error: 'Service unavailable' },
            { status: 503 }
          );
        })
      );

      await expect(preferencesService.getCategories()).rejects.toThrow('Service unavailable');
    });
  });

  describe('getUserPreferences', () => {
    it('should fetch user preferences', async () => {
      const uid = 'user123';
      server.use(
        http.get(`${PREFERENCES_API_BASE}/api/user/preferences/${uid}`, () => {
          return HttpResponse.json({
            success: true,
            data: {
              categories: ['technology', 'business'],
              keywords: ['AI', 'startups'],
              frequency: 'daily'
            }
          });
        })
      );

      const result = await preferencesService.getUserPreferences(uid);
      expect(result.categories).toHaveLength(2);
      expect(result.keywords).toHaveLength(2);
      expect(result.frequency).toBe('daily');
    });

    it('should return null for 404 (no preferences set)', async () => {
      server.use(
        http.get(`${PREFERENCES_API_BASE}/api/user/preferences/newuser`, () => {
          return HttpResponse.json(
            { error: 'Not found' },
            { status: 404 }
          );
        })
      );

      const result = await preferencesService.getUserPreferences('newuser');
      expect(result).toBeNull();
    });

    it('should throw error when uid is missing', async () => {
      await expect(preferencesService.getUserPreferences('')).rejects.toThrow('User ID is required');
      await expect(preferencesService.getUserPreferences(null)).rejects.toThrow('User ID is required');
    });

    it('should handle server errors', async () => {
      server.use(
        http.get(`${PREFERENCES_API_BASE}/api/user/preferences/user123`, () => {
          return HttpResponse.json(
            { error: 'Database error' },
            { status: 500 }
          );
        })
      );

      await expect(preferencesService.getUserPreferences('user123')).rejects.toThrow();
    });
  });

  describe('saveUserPreferences', () => {
    it('should save user preferences', async () => {
      const uid = 'user123';
      const preferences = {
        categories: ['technology'],
        keywords: ['AI'],
        frequency: 'weekly'
      };

      server.use(
        http.put(`${PREFERENCES_API_BASE}/api/user/preferences/${uid}`, async ({ request }) => {
          const body = await request.json();
          expect(body).toEqual(preferences);
          
          return HttpResponse.json({
            success: true,
            data: preferences
          });
        })
      );

      const result = await preferencesService.saveUserPreferences(uid, preferences);
      expect(result).toEqual(preferences);
    });

    it('should throw error when uid is missing', async () => {
      await expect(
        preferencesService.saveUserPreferences('', { categories: [] })
      ).rejects.toThrow('User ID is required');
    });

    it('should throw error when preferences is missing', async () => {
      await expect(
        preferencesService.saveUserPreferences('user123', null)
      ).rejects.toThrow('Preferences object is required');
    });

    it('should throw error when preferences is not an object', async () => {
      await expect(
        preferencesService.saveUserPreferences('user123', 'invalid')
      ).rejects.toThrow('Preferences object is required');
    });

    it('should handle validation errors', async () => {
      server.use(
        http.put(`${PREFERENCES_API_BASE}/api/user/preferences/user123`, () => {
          return HttpResponse.json(
            { error: 'Invalid categories' },
            { status: 400 }
          );
        })
      );

      await expect(
        preferencesService.saveUserPreferences('user123', { categories: [] })
      ).rejects.toThrow('Invalid categories');
    });
  });

  describe('updateUserPreferences', () => {
    it('should update specific preference fields', async () => {
      const uid = 'user123';
      const updates = { frequency: 'weekly' };

      server.use(
        http.patch(`${PREFERENCES_API_BASE}/api/user/preferences/${uid}`, async ({ request }) => {
          const body = await request.json();
          expect(body).toEqual(updates);
          
          return HttpResponse.json({
            success: true,
            data: { ...updates, updated: true }
          });
        })
      );

      const result = await preferencesService.updateUserPreferences(uid, updates);
      expect(result.frequency).toBe('weekly');
    });

    it('should throw error when uid is missing', async () => {
      await expect(
        preferencesService.updateUserPreferences('', { frequency: 'daily' })
      ).rejects.toThrow('User ID is required');
    });

    it('should throw error when updates is missing', async () => {
      await expect(
        preferencesService.updateUserPreferences('user123', null)
      ).rejects.toThrow('Updates object is required');
    });

    it('should handle server errors', async () => {
      server.use(
        http.patch(`${PREFERENCES_API_BASE}/api/user/preferences/user123`, () => {
          return HttpResponse.json(
            { error: 'Database connection failed' },
            { status: 500 }
          );
        })
      );

      await expect(
        preferencesService.updateUserPreferences('user123', { frequency: 'weekly' })
      ).rejects.toThrow('Database connection failed');
    });
  });

  describe('subscribeUser', () => {
    it('should subscribe user successfully', async () => {
      server.use(
        http.post(`${PREFERENCES_API_BASE}/api/user/subscribe/user123`, () => {
          return HttpResponse.json({
            success: true,
            data: { subscribed: true, frequency: 'daily' }
          });
        })
      );

      const result = await preferencesService.subscribeUser('user123');
      expect(result.subscribed).toBe(true);
    });

    it('should throw error when uid is missing', async () => {
      await expect(preferencesService.subscribeUser('')).rejects.toThrow('User ID is required');
    });

    it('should handle server errors', async () => {
      server.use(
        http.post(`${PREFERENCES_API_BASE}/api/user/subscribe/user123`, () => {
          return HttpResponse.json(
            { error: 'Subscription limit reached' },
            { status: 403 }
          );
        })
      );

      await expect(
        preferencesService.subscribeUser('user123')
      ).rejects.toThrow('Subscription limit reached');
    });
  });

  describe('unsubscribeUser', () => {
    it('should unsubscribe user successfully', async () => {
      server.use(
        http.delete(`${PREFERENCES_API_BASE}/api/user/unsubscribe/user123`, () => {
          return HttpResponse.json({
            success: true,
            data: { subscribed: false }
          });
        })
      );

      const result = await preferencesService.unsubscribeUser('user123');
      expect(result.subscribed).toBe(false);
    });

    it('should throw error when uid is missing', async () => {
      await expect(preferencesService.unsubscribeUser(null)).rejects.toThrow('User ID is required');
    });

    it('should handle server errors', async () => {
      server.use(
        http.delete(`${PREFERENCES_API_BASE}/api/user/unsubscribe/user123`, () => {
          return HttpResponse.json(
            { error: 'User not found' },
            { status: 404 }
          );
        })
      );

      await expect(
        preferencesService.unsubscribeUser('user123')
      ).rejects.toThrow('User not found');
    });
  });

  describe('pauseSubscription', () => {
    it('should pause subscription successfully', async () => {
      server.use(
        http.post(`${PREFERENCES_API_BASE}/api/user/preferences/user123/pause`, () => {
          return HttpResponse.json({
            success: true,
            data: { paused: true },
            message: 'Subscription paused'
          });
        })
      );

      const result = await preferencesService.pauseSubscription('user123');
      expect(result.success).toBe(true);
      expect(result.data.paused).toBe(true);
      expect(result.message).toBe('Subscription paused');
    });

    it('should throw error when uid is missing', async () => {
      await expect(preferencesService.pauseSubscription('')).rejects.toThrow('User ID is required');
    });

    it('should handle server errors', async () => {
      server.use(
        http.post(`${PREFERENCES_API_BASE}/api/user/preferences/user123/pause`, () => {
          return HttpResponse.json(
            { error: 'Already paused' },
            { status: 400 }
          );
        })
      );

      await expect(
        preferencesService.pauseSubscription('user123')
      ).rejects.toThrow('Already paused');
    });
  });

  describe('resumeSubscription', () => {
    it('should resume subscription successfully', async () => {
      server.use(
        http.post(`${PREFERENCES_API_BASE}/api/user/preferences/user123/resume`, () => {
          return HttpResponse.json({
            success: true,
            data: { paused: false },
            message: 'Subscription resumed'
          });
        })
      );

      const result = await preferencesService.resumeSubscription('user123');
      expect(result.success).toBe(true);
      expect(result.data.paused).toBe(false);
      expect(result.message).toBe('Subscription resumed');
    });

    it('should throw error when uid is missing', async () => {
      await expect(preferencesService.resumeSubscription('')).rejects.toThrow('User ID is required');
    });

    it('should handle server errors', async () => {
      server.use(
        http.post(`${PREFERENCES_API_BASE}/api/user/preferences/user123/resume`, () => {
          return HttpResponse.json(
            { error: 'Subscription not paused' },
            { status: 400 }
          );
        })
      );

      await expect(
        preferencesService.resumeSubscription('user123')
      ).rejects.toThrow('Subscription not paused');
    });
  });

  describe('validatePreferences', () => {
    it('should validate correct preferences', () => {
      const preferences = {
        categories: ['technology', 'business'],
        keywords: ['AI', 'startups'],
        frequency: 'daily',
        deliveryTime: '09:00'
      };

      const result = preferencesService.validatePreferences(preferences);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject missing categories', () => {
      const result = preferencesService.validatePreferences({});
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Categories must be an array');
    });

    it('should reject empty categories array', () => {
      const result = preferencesService.validatePreferences({ categories: [] });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('At least one category must be selected');
    });

    it('should reject too many categories', () => {
      const categories = Array(13).fill('category');
      const result = preferencesService.validatePreferences({ categories });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Maximum 12 categories allowed');
    });

    it('should reject too many keywords', () => {
      const keywords = Array(21).fill('keyword');
      const result = preferencesService.validatePreferences({
        categories: ['tech'],
        keywords
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Maximum 20 keywords allowed');
    });

    it('should reject keywords that are too long', () => {
      const result = preferencesService.validatePreferences({
        categories: ['tech'],
        keywords: ['a'.repeat(51)]
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Each keyword must be 50 characters or less');
    });

    it('should reject invalid frequency', () => {
      const result = preferencesService.validatePreferences({
        categories: ['tech'],
        frequency: 'monthly'
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Frequency must be either "daily" or "weekly"');
    });

    it('should reject invalid delivery time format', () => {
      const result = preferencesService.validatePreferences({
        categories: ['tech'],
        deliveryTime: '25:00'
      });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Delivery time must be in HH:MM format (00:00 to 23:59)');
    });

    it('should handle keywords as string', () => {
      const result = preferencesService.validatePreferences({
        categories: ['tech'],
        keywords: 'ai, ml, deep learning'
      });
      expect(result.valid).toBe(true);
    });
  });

  describe('formatKeywords', () => {
    it('should format string keywords to array', () => {
      const result = preferencesService.formatKeywords('AI, machine learning, startups');
      expect(result).toEqual(['AI', 'machine learning', 'startups']);
    });

    it('should handle array keywords', () => {
      const result = preferencesService.formatKeywords(['AI', 'ML', 'DL']);
      expect(result).toEqual(['AI', 'ML', 'DL']);
    });

    it('should remove empty strings', () => {
      const result = preferencesService.formatKeywords('AI, , ML, ');
      expect(result).toEqual(['AI', 'ML']);
    });

    it('should trim whitespace', () => {
      const result = preferencesService.formatKeywords('  AI  ,  ML  ');
      expect(result).toEqual(['AI', 'ML']);
    });

    it('should return empty array for null', () => {
      const result = preferencesService.formatKeywords(null);
      expect(result).toEqual([]);
    });

    it('should return empty array for undefined', () => {
      const result = preferencesService.formatKeywords(undefined);
      expect(result).toEqual([]);
    });

    it('should handle non-string, non-array input', () => {
      const result = preferencesService.formatKeywords(123);
      expect(result).toEqual([]);
    });
  });

  describe('parsePreferencesTimestamps', () => {
    it('should parse Firestore timestamps', () => {
      const preferences = {
        categories: ['tech'],
        createdAt: { _seconds: 1704067200 },
        updatedAt: { _seconds: 1704153600 },
        lastEmailSent: { _seconds: 1704240000 }
      };

      const result = preferencesService.parsePreferencesTimestamps(preferences);
      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeInstanceOf(Date);
      expect(result.lastEmailSent).toBeInstanceOf(Date);
      expect(result.categories).toEqual(['tech']);
    });

    it('should handle preferences without timestamps', () => {
      const preferences = { categories: ['tech'] };
      const result = preferencesService.parsePreferencesTimestamps(preferences);
      expect(result).toEqual({ categories: ['tech'] });
    });

    it('should return null for null input', () => {
      const result = preferencesService.parsePreferencesTimestamps(null);
      expect(result).toBeNull();
    });

    it('should handle partial timestamps', () => {
      const preferences = {
        categories: ['tech'],
        createdAt: { _seconds: 1704067200 }
      };
      const result = preferencesService.parsePreferencesTimestamps(preferences);
      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeUndefined();
    });
  });
});

describe('Error Handling and Edge Cases', () => {
  describe('Network Errors', () => {
    it('should handle network errors', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/categories`, () => {
          return HttpResponse.error();
        })
      );

      await expect(newsService.getCategories()).rejects.toThrow();
    });

    it('should handle timeout errors', async () => {
      server.use(
        http.get(`${NEWS_API_BASE}/latest`, async () => {
          await new Promise(resolve => setTimeout(resolve, 100));
          return HttpResponse.json({ success: true });
        })
      );

      // This should complete without timing out
      const result = await newsService.getLatestArticles();
      expect(result.success).toBe(true);
    });
  });
});