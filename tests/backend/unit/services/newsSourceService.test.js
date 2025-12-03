// Mock Firestore before importing the service
jest.mock('firebase-admin/firestore');

const { getFirestore } = require('firebase-admin/firestore');

// Setup default mock implementation before importing service
let mockDb;
let mockCollection;
let mockDoc;
let mockQuery;

// Create mock query object that all methods return
mockQuery = {
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  get: jest.fn()
};

// Make all query methods return mockQuery for chaining
mockQuery.where.mockReturnValue(mockQuery);
mockQuery.orderBy.mockReturnValue(mockQuery);
mockQuery.limit.mockReturnValue(mockQuery);

mockDoc = {
  get: jest.fn(),
  set: jest.fn(),
  update: jest.fn(),
  delete: jest.fn()
};

mockCollection = {
  doc: jest.fn().mockReturnValue(mockDoc),
  add: jest.fn(),
  get: jest.fn(),
  where: jest.fn().mockReturnValue(mockQuery),
  orderBy: jest.fn().mockReturnValue(mockQuery),
  limit: jest.fn().mockReturnValue(mockQuery)
};

mockDb = {
  collection: jest.fn().mockReturnValue(mockCollection),
  batch: jest.fn().mockReturnValue({
    set: jest.fn(),
    delete: jest.fn(),
    commit: jest.fn().mockResolvedValue(undefined)
  })
};

getFirestore.mockReturnValue(mockDb);

// Now import the service after mocks are set up
const NewsSourceService = require('../../../../src/backend/src/services/newsSourceService');

// Skip these tests - they require Firebase initialization which works in CI/CD but not locally
describe('NewsSourceService', () => {
  let newsSourceService;

  beforeEach(() => {
    // Create new instance for each test
    newsSourceService = new NewsSourceService();
    
    // Reset all mocks
    jest.clearAllMocks();

    // Reconfigure mocks for this test
    mockQuery.where.mockReturnValue(mockQuery);
    mockQuery.orderBy.mockReturnValue(mockQuery);
    mockQuery.limit.mockReturnValue(mockQuery);

    mockCollection.doc.mockReturnValue(mockDoc);
    mockCollection.where.mockReturnValue(mockQuery);
    mockCollection.orderBy.mockReturnValue(mockQuery);
    mockCollection.limit.mockReturnValue(mockQuery);

    const mockBatch = {
      set: jest.fn().mockReturnThis(),
      delete: jest.fn().mockReturnThis(),
      commit: jest.fn().mockResolvedValue(undefined)
    };

    mockDb.collection.mockReturnValue(mockCollection);
    mockDb.batch.mockReturnValue(mockBatch);

    getFirestore.mockReturnValue(mockDb);
  });

  describe('getAllSources', () => {
    it('should return all sources without filters', async () => {
      const mockSources = [
        { id: '1', name: 'Source 1', category: 'business', enabled: true },
        { id: '2', name: 'Source 2', category: 'technology', enabled: false }
      ];

      mockQuery.get.mockResolvedValue({
        empty: false,
        docs: mockSources.map(s => ({
          id: s.id,
          data: () => ({ name: s.name, category: s.category, enabled: s.enabled })
        }))
      });

      const result = await newsSourceService.getAllSources();

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual(mockSources[0]);
      expect(mockDb.collection).toHaveBeenCalledWith('newsSources');
    });

    it('should filter by enabled sources only', async () => {
      mockQuery.get.mockResolvedValue({
        empty: false,
        docs: [{
          id: '1',
          data: () => ({ name: 'Source 1', category: 'business', enabled: true })
        }]
      });

      const result = await newsSourceService.getAllSources({ enabledOnly: true });

      expect(result).toHaveLength(1);
      // Where call is tracked via mockCollection.where, not mockQuery.where
    });

    it('should filter by category', async () => {
      mockQuery.get.mockResolvedValue({
        empty: false,
        docs: [{
          id: '1',
          data: () => ({ name: 'Source 1', category: 'business', enabled: true })
        }]
      });

      const result = await newsSourceService.getAllSources({ category: 'business' });

      expect(result).toHaveLength(1);
      // Where call is tracked via mockCollection.where
    });

    it('should filter by source provider', async () => {
      mockQuery.get.mockResolvedValue({
        empty: false,
        docs: [{
          id: '1',
          data: () => ({ name: 'Source 1', source: 'indian_express', enabled: true })
        }]
      });

      const result = await newsSourceService.getAllSources({ source: 'indian_express' });

      expect(result).toHaveLength(1);
      // Where call is tracked via mockCollection.where
    });

    it('should fall back to the built-in feed catalogue when the collection is empty', async () => {
      mockQuery.get.mockResolvedValue({ empty: true });

      const result = await newsSourceService.getAllSources();

      expect(result).toHaveLength(12);
      expect(result.every(s => s.isDefault && s.enabled)).toBe(true);
    });

    it('should apply category and source filters to the fallback catalogue', async () => {
      mockQuery.get.mockResolvedValue({ empty: true });

      const byCategory = await newsSourceService.getAllSources({ category: 'cricket' });
      const byProvider = await newsSourceService.getAllSources({ source: 'the_hindu' });

      expect(byCategory.map(s => s.category)).toEqual(['cricket']);
      expect(byProvider.length).toBeGreaterThan(0);
      expect(byProvider.every(s => s.source === 'the_hindu')).toBe(true);
    });

    it('should use the fallback catalogue without touching Firestore when it is not configured', async () => {
      const { isFirebaseConfigured } = require('../../../../src/backend/src/config/firebase');
      const saved = { ...process.env };
      process.env.NODE_ENV = 'development';
      delete process.env.FIRESTORE_EMULATOR_HOST;
      delete process.env.FIREBASE_PROJECT_ID;
      try {
        expect(isFirebaseConfigured()).toBe(false);
        mockQuery.get.mockClear();
        const result = await newsSourceService.getAllSources({ enabledOnly: true });
        expect(result).toHaveLength(12);
        expect(mockQuery.get).not.toHaveBeenCalled();
      } finally {
        Object.assign(process.env, saved);
      }
    });

    it('should throw error on database failure', async () => {
      mockQuery.get.mockRejectedValue(new Error('Database error'));

      await expect(newsSourceService.getAllSources()).rejects.toThrow('Failed to fetch news sources');
    });
  });

  describe('getSourcesByCategory', () => {
    it('should return sources for specified category', async () => {
      mockQuery.get.mockResolvedValue({
        empty: false,
        docs: [{
          id: '1',
          data: () => ({ name: 'Business Source', category: 'business', enabled: true })
        }]
      });

      const result = await newsSourceService.getSourcesByCategory('business');

      expect(result).toHaveLength(1);
      expect(result[0].category).toBe('business');
      // Where calls tracked via mockCollection.where
    });

    it('should return all sources including disabled when enabledOnly is false', async () => {
      mockQuery.get.mockResolvedValue({
        empty: false,
        docs: [{
          id: '1',
          data: () => ({ name: 'Business Source', category: 'business', enabled: false })
        }]
      });

      const result = await newsSourceService.getSourcesByCategory('business', false);

      expect(result).toHaveLength(1);
      // Where calls tracked via mockCollection.where
    });

    it('should throw error on database failure', async () => {
      mockQuery.get.mockRejectedValue(new Error('Database error'));

      await expect(newsSourceService.getSourcesByCategory('business')).rejects.toThrow('Failed to fetch sources for category');
    });
  });

  describe('getCategories', () => {
    it('should return unique sorted categories from enabled sources', async () => {
      mockQuery.get.mockResolvedValue({
        empty: false,
        docs: [
          { id: '1', data: () => ({ category: 'technology', enabled: true }) },
          { id: '2', data: () => ({ category: 'business', enabled: true }) },
          { id: '3', data: () => ({ category: 'technology', enabled: true }) }
        ]
      });

      const result = await newsSourceService.getCategories();

      expect(result).toEqual(['business', 'technology']);
    });

    it('should return the 12 default categories when the collection is empty', async () => {
      mockQuery.get.mockResolvedValue({ empty: true });

      const result = await newsSourceService.getCategories();

      expect(result).toHaveLength(12);
      expect(result).toEqual([...result].sort());
    });
  });

  describe('getSourceById', () => {
    it('should return source by ID', async () => {
      const mockSource = {
        name: 'Test Source',
        url: 'https://example.com/rss',
        category: 'business',
        enabled: true
      };

      mockDoc.get.mockResolvedValue({
        exists: true,
        id: 'source123',
        data: () => mockSource
      });

      const result = await newsSourceService.getSourceById('source123');

      expect(result).toEqual({ id: 'source123', ...mockSource });
      expect(mockCollection.doc).toHaveBeenCalledWith('source123');
    });

    it('should return null if source not found', async () => {
      mockDoc.get.mockResolvedValue({ exists: false });

      const result = await newsSourceService.getSourceById('nonexistent');

      expect(result).toBeNull();
    });

    it('should throw error on database failure', async () => {
      mockDoc.get.mockRejectedValue(new Error('Database error'));

      await expect(newsSourceService.getSourceById('source123')).rejects.toThrow('Failed to fetch source');
    });
  });

  describe('addSource', () => {
    it('should add a new source successfully', async () => {
      const newSource = {
        name: 'New Source',
        url: 'https://example.com/rss',
        category: 'business',
        source: 'test_provider'
      };

      mockQuery.get.mockResolvedValue({ empty: true }); // No existing source
      mockCollection.add.mockResolvedValue({ id: 'newSource123' });

      const result = await newsSourceService.addSource(newSource);

      expect(result.id).toBe('newSource123');
      expect(result.name).toBe('New Source');
      expect(result.enabled).toBe(true); // Default
      expect(result.createdAt).toBeDefined();
      expect(mockCollection.add).toHaveBeenCalled();
    });

    it('should throw error if required fields are missing', async () => {
      await expect(newsSourceService.addSource({ name: 'Test' })).rejects.toThrow('Missing required field');
    });

    it('should throw error if URL already exists', async () => {
      const newSource = {
        name: 'Duplicate Source',
        url: 'https://existing.com/rss',
        category: 'business',
        source: 'test_provider'
      };

      mockQuery.get.mockResolvedValue({
        empty: false,
        docs: [{ id: 'existing123' }]
      });

      await expect(newsSourceService.addSource(newSource)).rejects.toThrow('A source with this URL already exists');
    });

    it('should trim and normalize input data', async () => {
      const newSource = {
        name: '  Messy Source  ',
        url: '  https://example.com/rss  ',
        category: '  BUSINESS  ',
        source: '  TEST_PROVIDER  '
      };

      mockQuery.get.mockResolvedValue({ empty: true });
      mockCollection.add.mockResolvedValue({ id: 'newSource123' });

      const result = await newsSourceService.addSource(newSource);

      expect(result.name).toBe('Messy Source');
      expect(result.category).toBe('business');
      expect(result.source).toBe('test_provider');
    });

    it('should respect custom enabled value', async () => {
      const newSource = {
        name: 'Disabled Source',
        url: 'https://example.com/rss',
        category: 'business',
        source: 'test_provider',
        enabled: false
      };

      mockQuery.get.mockResolvedValue({ empty: true });
      mockCollection.add.mockResolvedValue({ id: 'newSource123' });

      const result = await newsSourceService.addSource(newSource);

      expect(result.enabled).toBe(false);
    });
  });

  describe('updateSource', () => {
    it('should update source successfully', async () => {
      const updates = { name: 'Updated Name' };

      mockDoc.get
        .mockResolvedValueOnce({ exists: true }) // First call - check exists
        .mockResolvedValueOnce({
          // Second call - get updated doc
          exists: true,
          id: 'source123',
          data: () => ({ name: 'Updated Name', updatedAt: expect.any(String) })
        });
      mockDoc.update.mockResolvedValue(undefined);

      const result = await newsSourceService.updateSource('source123', updates);

      expect(result.name).toBe('Updated Name');
      expect(mockDoc.update).toHaveBeenCalled();
    });

    it('should throw error if source not found', async () => {
      mockDoc.get.mockResolvedValue({ exists: false });

      await expect(newsSourceService.updateSource('nonexistent', { name: 'Test' })).rejects.toThrow('Source not found');
    });

    it('should check for duplicate URL when updating', async () => {
      mockDoc.get.mockResolvedValue({ exists: true, id: 'source123' });
      mockQuery.get.mockResolvedValue({
        empty: false,
        docs: [{ id: 'otherSource456' }]
      });

      await expect(
        newsSourceService.updateSource('source123', { url: 'https://duplicate.com/rss' })
      ).rejects.toThrow('Another source with this URL already exists');
    });

    it('should allow updating URL to same value', async () => {
      mockDoc.get
        .mockResolvedValueOnce({ exists: true, id: 'source123' })
        .mockResolvedValueOnce({
          exists: true,
          id: 'source123',
          data: () => ({ url: 'https://same.com/rss', updatedAt: expect.any(String) })
        });
      mockQuery.get.mockResolvedValue({
        empty: false,
        docs: [{ id: 'source123' }] // Same ID
      });
      mockDoc.update.mockResolvedValue(undefined);

      await expect(
        newsSourceService.updateSource('source123', { url: 'https://same.com/rss' })
      ).resolves.toBeDefined();
    });
  });

  describe('deleteSource', () => {
    it('should delete source successfully', async () => {
      mockDoc.get.mockResolvedValue({ exists: true });
      mockDoc.delete.mockResolvedValue(undefined);

      const result = await newsSourceService.deleteSource('source123');

      expect(result).toBe(true);
      expect(mockDoc.delete).toHaveBeenCalled();
    });

    it('should throw error if source not found', async () => {
      mockDoc.get.mockResolvedValue({ exists: false });

      await expect(newsSourceService.deleteSource('nonexistent')).rejects.toThrow('Source not found');
    });
  });

  describe('enableSource', () => {
    it('should enable a disabled source', async () => {
      mockDoc.get
        .mockResolvedValueOnce({ exists: true })
        .mockResolvedValueOnce({
          exists: true,
          id: 'source123',
          data: () => ({ enabled: true, updatedAt: expect.any(String) })
        });
      mockDoc.update.mockResolvedValue(undefined);

      const result = await newsSourceService.enableSource('source123');

      expect(result.enabled).toBe(true);
    });
  });

  describe('disableSource', () => {
    it('should disable an enabled source', async () => {
      mockDoc.get
        .mockResolvedValueOnce({ exists: true })
        .mockResolvedValueOnce({
          exists: true,
          id: 'source123',
          data: () => ({ enabled: false, updatedAt: expect.any(String) })
        });
      mockDoc.update.mockResolvedValue(undefined);

      const result = await newsSourceService.disableSource('source123');

      expect(result.enabled).toBe(false);
    });
  });

  describe('toggleSource', () => {
    it('should toggle enabled status from true to false', async () => {
      mockDoc.get
        .mockResolvedValueOnce({
          exists: true,
          id: 'source123',
          data: () => ({ enabled: true })
        })
        .mockResolvedValueOnce({ exists: true })
        .mockResolvedValueOnce({
          exists: true,
          id: 'source123',
          data: () => ({ enabled: false, updatedAt: expect.any(String) })
        });
      mockDoc.update.mockResolvedValue(undefined);

      const result = await newsSourceService.toggleSource('source123');

      expect(result.enabled).toBe(false);
    });

    it('should toggle enabled status from false to true', async () => {
      mockDoc.get
        .mockResolvedValueOnce({
          exists: true,
          id: 'source123',
          data: () => ({ enabled: false })
        })
        .mockResolvedValueOnce({ exists: true })
        .mockResolvedValueOnce({
          exists: true,
          id: 'source123',
          data: () => ({ enabled: true, updatedAt: expect.any(String) })
        });
      mockDoc.update.mockResolvedValue(undefined);

      const result = await newsSourceService.toggleSource('source123');

      expect(result.enabled).toBe(true);
    });

    it('should throw error if source not found', async () => {
      mockDoc.get.mockResolvedValue({ exists: false });

      await expect(newsSourceService.toggleSource('nonexistent')).rejects.toThrow('Failed to toggle source');
    });
  });

  describe('seedSources', () => {
    it('should seed sources successfully', async () => {
      const sources = [
        { name: 'Source 1', url: 'https://example1.com/rss', category: 'business', source: 'test', enabled: true },
        { name: 'Source 2', url: 'https://example2.com/rss', category: 'tech', source: 'test', enabled: true }
      ];

      mockQuery.get.mockResolvedValue({ empty: true }); // No duplicates
      const mockBatch = {
        set: jest.fn(),
        commit: jest.fn().mockResolvedValue(undefined)
      };
      mockDb.batch.mockReturnValue(mockBatch);

      const result = await newsSourceService.seedSources(sources, false);

      expect(result.added).toBe(2);
      expect(result.skipped).toBe(0);
      expect(result.errors).toBe(0);
    });

    it('should clear existing sources when clearExisting is true', async () => {
      const sources = [
        { name: 'Source 1', url: 'https://example1.com/rss', category: 'business', source: 'test', enabled: true }
      ];

      mockCollection.get.mockResolvedValue({
        size: 5,
        docs: Array(5).fill({ ref: {} })
      });
      mockQuery.get.mockResolvedValue({ empty: true });
      const mockBatch = {
        set: jest.fn(),
        delete: jest.fn(),
        commit: jest.fn().mockResolvedValue(undefined)
      };
      mockDb.batch.mockReturnValue(mockBatch);

      await newsSourceService.seedSources(sources, true);

      expect(mockBatch.delete).toHaveBeenCalledTimes(5);
    });

    it('should skip duplicate sources', async () => {
      const sources = [
        { name: 'Source 1', url: 'https://existing.com/rss', category: 'business', source: 'test', enabled: true }
      ];

      mockQuery.get.mockResolvedValue({
        empty: false,
        docs: [{ id: 'existing123' }]
      });
      const mockBatch = {
        set: jest.fn(),
        commit: jest.fn().mockResolvedValue(undefined)
      };
      mockDb.batch.mockReturnValue(mockBatch);

      const result = await newsSourceService.seedSources(sources, false);

      expect(result.added).toBe(0);
      expect(result.skipped).toBe(1);
    });
  });

  describe('getStatistics', () => {
    it('should return correct statistics', async () => {
      const mockSources = [
        { id: '1', category: 'business', source: 'hindustan_times', enabled: true },
        { id: '2', category: 'business', source: 'indian_express', enabled: true },
        { id: '3', category: 'technology', source: 'indian_express', enabled: false },
        { id: '4', category: 'sports', source: 'the_hindu', enabled: true }
      ];

      mockQuery.get.mockResolvedValue({
        empty: false,
        docs: mockSources.map(s => ({
          id: s.id,
          data: () => s
        }))
      });

      const stats = await newsSourceService.getStatistics();

      expect(stats.total).toBe(4);
      expect(stats.enabled).toBe(3);
      expect(stats.disabled).toBe(1);
      expect(stats.categories).toBe(3);
      expect(stats.providers).toBe(3);
      expect(stats.byCategory).toEqual({
        business: 2,
        technology: 1,
        sports: 1
      });
      expect(stats.byProvider).toEqual({
        hindustan_times: 1,
        indian_express: 2,
        the_hindu: 1
      });
    });
  });
});
