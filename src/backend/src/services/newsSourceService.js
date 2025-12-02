const { getFirestore } = require('firebase-admin/firestore');
const { isFirebaseConfigured } = require('../config/firebase');
const { getDefaultSources } = require('../config/rssFeeds');

/**
 * Apply getAllSources-style filters to the built-in default catalogue.
 */
function filterDefaultSources(options = {}) {
  return getDefaultSources().filter(s =>
    (!options.category || s.category === options.category) &&
    (!options.source || s.source === options.source)
  );
}

/**
 * News Source Service
 * Manages RSS feed sources in Firestore with CRUD operations
 * Supports dynamic source management for admin users
 */
class NewsSourceService {
  constructor() {
    this.db = null;
    this.collection = 'newsSources';
  }

  /**
   * Lazy initialization of Firestore
   * @returns {Firestore} Firestore instance
   */
  getDb() {
    if (!this.db) {
      this.db = getFirestore();
    }
    return this.db;
  }

  /**
   * Get all news sources
   * @param {Object} options - Query options
   * @param {boolean} options.enabledOnly - Filter by enabled sources only
   * @param {string} options.category - Filter by category
   * @param {string} options.source - Filter by source provider (hindustan_times, indian_express, etc.)
   * @returns {Promise<Array>} Array of news sources
   */
  async getAllSources(options = {}) {
    // No Firestore (no credentials, no emulator): serve the built-in catalogue
    if (!isFirebaseConfigured()) {
      return filterDefaultSources(options);
    }

    try {
      const db = this.getDb();
      let query = db.collection(this.collection);

      // Apply filters
      if (options.enabledOnly) {
        query = query.where('enabled', '==', true);
      }
      if (options.category) {
        query = query.where('category', '==', options.category);
      }
      if (options.source) {
        query = query.where('source', '==', options.source);
      }

      // Order by category, then name
      query = query.orderBy('category').orderBy('name');

      const snapshot = await query.get();

      // Collection not seeded yet: fall back to the default catalogue
      if (snapshot.empty) {
        return filterDefaultSources(options);
      }

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    } catch (error) {
      console.error('Error fetching news sources:', error);
      throw new Error(`Failed to fetch news sources: ${error.message}`);
    }
  }

  /**
   * Get sources by category
   * @param {string} category - Category name
   * @param {boolean} enabledOnly - Return only enabled sources
   * @returns {Promise<Array>} Array of sources in category
   */
  async getSourcesByCategory(category, enabledOnly = true) {
    try {
      const db = this.getDb();
      let query = db.collection(this.collection)
        .where('category', '==', category);

      if (enabledOnly) {
        query = query.where('enabled', '==', true);
      }

      const snapshot = await query.get();
      
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    } catch (error) {
      console.error(`Error fetching sources for category ${category}:`, error);
      throw new Error(`Failed to fetch sources for category: ${error.message}`);
    }
  }

  /**
   * Get unique categories from all sources
   * @param {boolean} enabledOnly - Return categories with enabled sources only
   * @returns {Promise<Array<string>>} Array of unique category names
   */
  async getCategories(enabledOnly = true) {
    try {
      const sources = await this.getAllSources({ enabledOnly });
      const categories = [...new Set(sources.map(source => source.category))];
      return categories.sort();
    } catch (error) {
      console.error('Error fetching categories:', error);
      throw new Error(`Failed to fetch categories: ${error.message}`);
    }
  }

  /**
   * Get source by ID
   * @param {string} sourceId - Source document ID
   * @returns {Promise<Object|null>} Source object or null if not found
   */
  async getSourceById(sourceId) {
    try {
      const db = this.getDb();
      const doc = await db.collection(this.collection).doc(sourceId).get();
      
      if (!doc.exists) {
        return null;
      }

      return {
        id: doc.id,
        ...doc.data()
      };
    } catch (error) {
      console.error(`Error fetching source ${sourceId}:`, error);
      throw new Error(`Failed to fetch source: ${error.message}`);
    }
  }

  /**
   * Add a new news source
   * @param {Object} sourceData - Source data
   * @param {string} sourceData.name - Display name
   * @param {string} sourceData.url - RSS feed URL
   * @param {string} sourceData.category - Category (business, technology, etc.)
   * @param {string} sourceData.source - Source provider (hindustan_times, indian_express, etc.)
   * @param {boolean} sourceData.enabled - Whether source is enabled (default: true)
   * @returns {Promise<Object>} Created source with ID
   */
  async addSource(sourceData) {
    try {
      const db = this.getDb();
      
      // Validate required fields
      const requiredFields = ['name', 'url', 'category', 'source'];
      for (const field of requiredFields) {
        if (!sourceData[field]) {
          throw new Error(`Missing required field: ${field}`);
        }
      }

      // Check if URL already exists
      const existingQuery = await db.collection(this.collection)
        .where('url', '==', sourceData.url)
        .limit(1)
        .get();

      if (!existingQuery.empty) {
        throw new Error('A source with this URL already exists');
      }

      const timestamp = new Date().toISOString();
      const newSource = {
        name: sourceData.name.trim(),
        url: sourceData.url.trim(),
        category: sourceData.category.toLowerCase().trim(),
        source: sourceData.source.toLowerCase().trim(),
        enabled: sourceData.enabled !== undefined ? sourceData.enabled : true,
        createdAt: timestamp,
        updatedAt: timestamp
      };

      const docRef = await db.collection(this.collection).add(newSource);
      
      return {
        id: docRef.id,
        ...newSource
      };
    } catch (error) {
      console.error('Error adding news source:', error);
      throw new Error(`Failed to add news source: ${error.message}`);
    }
  }

  /**
   * Update an existing news source
   * @param {string} sourceId - Source document ID
   * @param {Object} updates - Fields to update
   * @returns {Promise<Object>} Updated source
   */
  async updateSource(sourceId, updates) {
    try {
      const db = this.getDb();
      const docRef = db.collection(this.collection).doc(sourceId);
      const doc = await docRef.get();

      if (!doc.exists) {
        throw new Error('Source not found');
      }

      // If URL is being updated, check for duplicates
      if (updates.url) {
        const existingQuery = await db.collection(this.collection)
          .where('url', '==', updates.url)
          .limit(1)
          .get();

        if (!existingQuery.empty && existingQuery.docs[0].id !== sourceId) {
          throw new Error('Another source with this URL already exists');
        }
      }

      const updateData = {
        ...updates,
        updatedAt: new Date().toISOString()
      };

      // Clean up update data
      if (updateData.name) updateData.name = updateData.name.trim();
      if (updateData.url) updateData.url = updateData.url.trim();
      if (updateData.category) updateData.category = updateData.category.toLowerCase().trim();
      if (updateData.source) updateData.source = updateData.source.toLowerCase().trim();

      await docRef.update(updateData);

      const updated = await docRef.get();
      return {
        id: updated.id,
        ...updated.data()
      };
    } catch (error) {
      console.error(`Error updating source ${sourceId}:`, error);
      throw new Error(`Failed to update source: ${error.message}`);
    }
  }

  /**
   * Delete a news source
   * @param {string} sourceId - Source document ID
   * @returns {Promise<boolean>} True if deleted
   */
  async deleteSource(sourceId) {
    try {
      const db = this.getDb();
      const docRef = db.collection(this.collection).doc(sourceId);
      const doc = await docRef.get();

      if (!doc.exists) {
        throw new Error('Source not found');
      }

      await docRef.delete();
      return true;
    } catch (error) {
      console.error(`Error deleting source ${sourceId}:`, error);
      throw new Error(`Failed to delete source: ${error.message}`);
    }
  }

  /**
   * Enable a news source
   * @param {string} sourceId - Source document ID
   * @returns {Promise<Object>} Updated source
   */
  async enableSource(sourceId) {
    return this.updateSource(sourceId, { enabled: true });
  }

  /**
   * Disable a news source
   * @param {string} sourceId - Source document ID
   * @returns {Promise<Object>} Updated source
   */
  async disableSource(sourceId) {
    return this.updateSource(sourceId, { enabled: false });
  }

  /**
   * Toggle source enabled status
   * @param {string} sourceId - Source document ID
   * @returns {Promise<Object>} Updated source
   */
  async toggleSource(sourceId) {
    try {
      const source = await this.getSourceById(sourceId);
      if (!source) {
        throw new Error('Source not found');
      }
      return this.updateSource(sourceId, { enabled: !source.enabled });
    } catch (error) {
      console.error(`Error toggling source ${sourceId}:`, error);
      throw new Error(`Failed to toggle source: ${error.message}`);
    }
  }

  /**
   * Seed initial sources to Firestore
   * @param {Array<Object>} sources - Array of source objects
   * @param {boolean} clearExisting - Clear existing sources before seeding
   * @returns {Promise<Object>} Seed results
   */
  async seedSources(sources, clearExisting = false) {
    try {
      const db = this.getDb();
      let added = 0;
      let skipped = 0;
      let errors = 0;

      // Clear existing sources if requested
      if (clearExisting) {
        const existing = await db.collection(this.collection).get();
        const batch = db.batch();
        existing.docs.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        console.log(`🗑️  Cleared ${existing.size} existing sources`);
      }

      // Add sources in batches of 500 (Firestore limit)
      const batchSize = 500;
      for (let i = 0; i < sources.length; i += batchSize) {
        const batch = db.batch();
        const batchSources = sources.slice(i, i + batchSize);

        for (const source of batchSources) {
          try {
            // Check if source already exists
            const existingQuery = await db.collection(this.collection)
              .where('url', '==', source.url)
              .limit(1)
              .get();

            if (existingQuery.empty) {
              const docRef = db.collection(this.collection).doc();
              batch.set(docRef, {
                ...source,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
              });
              added++;
            } else {
              skipped++;
            }
          } catch (error) {
            console.error(`Error processing source ${source.name}:`, error.message);
            errors++;
          }
        }

        await batch.commit();
      }

      return {
        added,
        skipped,
        errors,
        total: sources.length
      };
    } catch (error) {
      console.error('Error seeding sources:', error);
      throw new Error(`Failed to seed sources: ${error.message}`);
    }
  }

  /**
   * Get source statistics
   * @returns {Promise<Object>} Statistics object
   */
  async getStatistics() {
    try {
      const sources = await this.getAllSources();
      const enabled = sources.filter(s => s.enabled).length;
      const categories = [...new Set(sources.map(s => s.category))].length;
      const providers = [...new Set(sources.map(s => s.source))].length;

      const byCategory = {};
      const byProvider = {};

      sources.forEach(source => {
        byCategory[source.category] = (byCategory[source.category] || 0) + 1;
        byProvider[source.source] = (byProvider[source.source] || 0) + 1;
      });

      return {
        total: sources.length,
        enabled,
        disabled: sources.length - enabled,
        categories,
        providers,
        byCategory,
        byProvider
      };
    } catch (error) {
      console.error('Error fetching statistics:', error);
      throw new Error(`Failed to fetch statistics: ${error.message}`);
    }
  }
}

// Export the class, not a singleton instance
module.exports = NewsSourceService;
