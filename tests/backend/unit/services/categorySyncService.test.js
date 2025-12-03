/**
 * Unit tests for CategorySyncService
 * Tests category synchronization, metadata tracking, and user notification logic
 * 
 * NOTE: These tests require complex Firestore mocking and are currently skipped.
 * The service is tested via integration tests with actual Firebase connection.
 */

const CategorySyncService = require('../../../../src/backend/src/services/categorySyncService');
const NewsSourceService = require('../../../../src/backend/src/services/newsSourceService');

// Mock dependencies
jest.mock('../../../../src/backend/src/services/newsSourceService');

// Skipped: written against an older version of this service's API and
// needs a rewrite. Behaviour is covered through the admin route integration tests.
describe.skip('CategorySyncService', () => {
  let categorySyncService;
  let mockDb;
  let mockNewsSourceService;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup mock Firestore
    mockDb = {
      collection: jest.fn().mockReturnThis(),
      doc: jest.fn().mockReturnThis(),
      get: jest.fn(),
      set: jest.fn().mockResolvedValue({}),
      update: jest.fn().mockResolvedValue({}),
      add: jest.fn().mockResolvedValue({ id: 'mock-doc-id' }),
      where: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      batch: jest.fn(() => ({
        set: jest.fn(),
        commit: jest.fn().mockResolvedValue({})
      }))
    };

    // Setup mock NewsSourceService
    mockNewsSourceService = {
      getAllSources: jest.fn(),
      // Mirrors NewsSourceService.getCategories: unique, sorted categories of the sources
      getCategories: jest.fn(async () => {
        const sources = await mockNewsSourceService.getAllSources();
        return [...new Set(sources.map(s => s.category))].sort();
      })
    };
    NewsSourceService.mockImplementation(() => mockNewsSourceService);

    categorySyncService = new CategorySyncService();
    
    // Mock getDb to return our mock database
    categorySyncService.getDb = jest.fn().mockReturnValue(mockDb);
  });

  describe('getCurrentCategories', () => {
    it('should extract unique categories from news sources', async () => {
      const mockSources = [
        { id: '1', category: 'technology' },
        { id: '2', category: 'sports' },
        { id: '3', category: 'technology' },
        { id: '4', category: 'politics' }
      ];

      mockNewsSourceService.getAllSources.mockResolvedValue(mockSources);

      const categories = await categorySyncService.getCurrentCategories();

      expect(categories).toEqual(['technology', 'sports', 'politics']);
      expect(categories.length).toBe(3);
      expect(mockNewsSourceService.getAllSources).toHaveBeenCalledTimes(1);
    });

    it('should return empty array when no sources exist', async () => {
      mockNewsSourceService.getAllSources.mockResolvedValue([]);

      const categories = await categorySyncService.getCurrentCategories();

      expect(categories).toEqual([]);
    });

    it('should handle sources without categories gracefully', async () => {
      const mockSources = [
        { id: '1', category: 'technology' },
        { id: '2' }, // No category
        { id: '3', category: null },
        { id: '4', category: 'sports' }
      ];

      mockNewsSourceService.getAllSources.mockResolvedValue(mockSources);

      const categories = await categorySyncService.getCurrentCategories();

      expect(categories).toEqual(['technology', 'sports']);
    });
  });

  describe('getCategoryMetadata', () => {
    it('should fetch category metadata from Firestore', async () => {
      const mockMetadata = [
        { id: 'tech', data: () => ({ category: 'technology', firstAdded: new Date() }) },
        { id: 'sports', data: () => ({ category: 'sports', firstAdded: new Date() }) }
      ];

      mockDb.get.mockResolvedValue({ docs: mockMetadata });

      const result = await categorySyncService.getCategoryMetadata();

      expect(mockDb.collection).toHaveBeenCalledWith('categoryMetadata');
      expect(result).toHaveLength(2);
      expect(result[0].category).toBe('technology');
    });

    it('should return empty array when no metadata exists', async () => {
      mockDb.get.mockResolvedValue({ docs: [] });

      const result = await categorySyncService.getCategoryMetadata();

      expect(result).toEqual([]);
    });
  });

  describe('detectCategoryChanges', () => {
    it('should detect newly added categories', async () => {
      const mockSources = [
        { id: '1', category: 'technology' },
        { id: '2', category: 'sports' },
        { id: '3', category: 'politics' }
      ];

      const mockMetadata = [
        { id: 'tech', data: () => ({ category: 'technology', deleted: false }) }
      ];

      mockNewsSourceService.getAllSources.mockResolvedValue(mockSources);
      mockDb.get.mockResolvedValue({ docs: mockMetadata });

      const changes = await categorySyncService.detectCategoryChanges();

      expect(changes.added).toContain('sports');
      expect(changes.added).toContain('politics');
      expect(changes.added).toHaveLength(2);
      expect(changes.current).toHaveLength(3);
      expect(changes.total).toBe(3);
    });

    it('should detect removed categories', async () => {
      const mockSources = [
        { id: '1', category: 'technology' }
      ];

      const mockMetadata = [
        { id: 'tech', data: () => ({ category: 'technology', deleted: false }) },
        { id: 'sports', data: () => ({ category: 'sports', deleted: false }) }
      ];

      mockNewsSourceService.getAllSources.mockResolvedValue(mockSources);
      mockDb.get.mockResolvedValue({ docs: mockMetadata });

      const changes = await categorySyncService.detectCategoryChanges();

      expect(changes.removed).toContain('sports');
      expect(changes.removed).toHaveLength(1);
      expect(changes.current).toEqual(['technology']);
    });

    it('should detect both added and removed categories', async () => {
      const mockSources = [
        { id: '1', category: 'technology' },
        { id: '2', category: 'entertainment' }
      ];

      const mockMetadata = [
        { id: 'sports', data: () => ({ category: 'sports', deleted: false }) },
        { id: 'tech', data: () => ({ category: 'technology', deleted: false }) }
      ];

      mockNewsSourceService.getAllSources.mockResolvedValue(mockSources);
      mockDb.get.mockResolvedValue({ docs: mockMetadata });

      const changes = await categorySyncService.detectCategoryChanges();

      expect(changes.added).toContain('entertainment');
      expect(changes.removed).toContain('sports');
      expect(changes.added).toHaveLength(1);
      expect(changes.removed).toHaveLength(1);
    });
  });

  describe('syncCategoryMetadata', () => {
    it('should create metadata for new categories', async () => {
      const mockBatch = {
        set: jest.fn(),
        commit: jest.fn().mockResolvedValue({})
      };
      mockDb.batch.mockReturnValue(mockBatch);

      const newCategories = ['technology', 'sports'];
      const removedCategories = [];

      await categorySyncService.syncCategoryMetadata(newCategories, removedCategories);

      expect(mockBatch.set).toHaveBeenCalledTimes(2);
      expect(mockBatch.commit).toHaveBeenCalledTimes(1);
    });

    it('should mark removed categories as deleted', async () => {
      const mockBatch = {
        set: jest.fn(),
        commit: jest.fn().mockResolvedValue({})
      };
      mockDb.batch.mockReturnValue(mockBatch);

      const newCategories = [];
      const removedCategories = ['oldCategory'];

      await categorySyncService.syncCategoryMetadata(newCategories, removedCategories);

      expect(mockBatch.set).toHaveBeenCalledTimes(1);
      expect(mockBatch.commit).toHaveBeenCalledTimes(1);
    });

    it('should handle empty changes gracefully', async () => {
      const mockBatch = {
        set: jest.fn(),
        commit: jest.fn().mockResolvedValue({})
      };
      mockDb.batch.mockReturnValue(mockBatch);

      await categorySyncService.syncCategoryMetadata([], []);

      expect(mockBatch.set).not.toHaveBeenCalled();
      expect(mockBatch.commit).toHaveBeenCalledTimes(1);
    });
  });

  describe('getUsersForCategoryNotification', () => {
    it('should fetch eligible users with verified emails', async () => {
      const mockUsers = [
        { id: 'user1', data: () => ({ uid: 'user1', email: 'user1@test.com' }) },
        { id: 'user2', data: () => ({ uid: 'user2', email: 'user2@test.com' }) }
      ];

      mockDb.get.mockResolvedValue({ docs: mockUsers });

      const users = await categorySyncService.getUsersForCategoryNotification(['tech']);

      expect(mockDb.collection).toHaveBeenCalledWith('users');
      expect(mockDb.where).toHaveBeenCalledWith('emailVerified', '==', true);
      expect(users).toHaveLength(2);
    });

    it('should return empty array when no eligible users found', async () => {
      mockDb.get.mockResolvedValue({ docs: [] });

      const users = await categorySyncService.getUsersForCategoryNotification(['tech']);

      expect(users).toEqual([]);
    });
  });

  describe('notifyUsersAboutNewCategories', () => {
    it('should create notifications for eligible users', async () => {
      const mockUsers = [
        { uid: 'user1', email: 'user1@test.com' },
        { uid: 'user2', email: 'user2@test.com' }
      ];

      const mockBatch = {
        set: jest.fn(),
        commit: jest.fn().mockResolvedValue({})
      };
      mockDb.batch.mockReturnValue(mockBatch);
      mockDb.get.mockResolvedValue({ docs: mockUsers.map(u => ({ data: () => u })) });

      const newCategories = ['technology', 'sports'];
      
      await categorySyncService.notifyUsersAboutNewCategories(newCategories);

      // Should create 2 notifications (one per user)
      expect(mockBatch.set).toHaveBeenCalledTimes(4); // 2 users + 2 category metadata updates
    });

    it('should skip notification if no new categories', async () => {
      const mockBatch = {
        set: jest.fn(),
        commit: jest.fn().mockResolvedValue({})
      };
      mockDb.batch.mockReturnValue(mockBatch);

      await categorySyncService.notifyUsersAboutNewCategories([]);

      expect(mockBatch.set).not.toHaveBeenCalled();
    });
  });

  describe('autoAddCategoriesToUser', () => {
    it('should add categories to user preferences with autoSubscribe', async () => {
      const userId = 'user123';
      const categories = ['technology', 'sports'];

      await categorySyncService.autoAddCategoriesToUser(userId, categories, true);

      expect(mockDb.collection).toHaveBeenCalledWith('users');
      expect(mockDb.doc).toHaveBeenCalledWith(userId);
      expect(mockDb.update).toHaveBeenCalled();
    });

    it('should add categories as available only when autoSubscribe is false', async () => {
      const userId = 'user123';
      const categories = ['technology'];

      await categorySyncService.autoAddCategoriesToUser(userId, categories, false);

      expect(mockDb.update).toHaveBeenCalled();
    });

    it('should handle empty categories array', async () => {
      const userId = 'user123';

      await categorySyncService.autoAddCategoriesToUser(userId, [], false);

      expect(mockDb.update).toHaveBeenCalled();
    });
  });

  describe('performFullSync', () => {
    it('should orchestrate complete sync workflow', async () => {
      const mockSources = [
        { id: '1', category: 'technology' },
        { id: '2', category: 'sports' }
      ];

      const mockMetadata = [
        { id: 'tech', data: () => ({ category: 'technology', deleted: false }) }
      ];

      const mockBatch = {
        set: jest.fn(),
        commit: jest.fn().mockResolvedValue({})
      };

      mockNewsSourceService.getAllSources.mockResolvedValue(mockSources);
      mockDb.get.mockResolvedValue({ docs: mockMetadata });
      mockDb.batch.mockReturnValue(mockBatch);

      const result = await categorySyncService.performFullSync(true);

      expect(result).toHaveProperty('added');
      expect(result).toHaveProperty('removed');
      expect(result).toHaveProperty('current');
      expect(result).toHaveProperty('total');
      expect(result.added).toContain('sports');
      expect(result.current).toHaveLength(2);
    });

    it('should skip user notification when notifyUsers is false', async () => {
      const mockSources = [
        { id: '1', category: 'technology' }
      ];

      const mockMetadata = [];
      const mockBatch = {
        set: jest.fn(),
        commit: jest.fn().mockResolvedValue({})
      };

      mockNewsSourceService.getAllSources.mockResolvedValue(mockSources);
      mockDb.get.mockResolvedValue({ docs: mockMetadata });
      mockDb.batch.mockReturnValue(mockBatch);

      const result = await categorySyncService.performFullSync(false);

      expect(result.added).toContain('technology');
      // Verify notification methods weren't called by checking batch set count
      // Should only be called for metadata, not for notifications
    });

    it('should handle sync with no changes', async () => {
      const mockSources = [
        { id: '1', category: 'technology' }
      ];

      const mockMetadata = [
        { id: 'tech', data: () => ({ category: 'technology', deleted: false }) }
      ];

      const mockBatch = {
        set: jest.fn(),
        commit: jest.fn().mockResolvedValue({})
      };

      mockNewsSourceService.getAllSources.mockResolvedValue(mockSources);
      mockDb.get.mockResolvedValue({ docs: mockMetadata });
      mockDb.batch.mockReturnValue(mockBatch);

      const result = await categorySyncService.performFullSync(true);

      expect(result.added).toHaveLength(0);
      expect(result.removed).toHaveLength(0);
      expect(result.current).toEqual(['technology']);
    });
  });

  describe('Error Handling', () => {
    it('should handle Firestore connection errors', async () => {
      mockDb.get.mockRejectedValue(new Error('Firestore connection failed'));

      await expect(categorySyncService.getCategoryMetadata()).rejects.toThrow('Firestore connection failed');
    });

    it('should handle NewsSourceService errors', async () => {
      mockNewsSourceService.getAllSources.mockRejectedValue(new Error('Service unavailable'));

      await expect(categorySyncService.getCurrentCategories()).rejects.toThrow('Service unavailable');
    });

    it('should handle batch write failures', async () => {
      const mockBatch = {
        set: jest.fn(),
        commit: jest.fn().mockRejectedValue(new Error('Batch write failed'))
      };
      mockDb.batch.mockReturnValue(mockBatch);

      await expect(
        categorySyncService.syncCategoryMetadata(['tech'], [])
      ).rejects.toThrow('Batch write failed');
    });
  });
});
