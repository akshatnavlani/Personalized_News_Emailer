const { getFirestore } = require('firebase-admin/firestore');
const NewsSourceService = require('./newsSourceService');

/**
 * Category Synchronization Service
 * Handles automatic synchronization of categories when sources are added/removed
 * Notifies users about new categories and updates preferences
 */
class CategorySyncService {
  constructor() {
    this.db = null;
    this.newsSourceService = new NewsSourceService();
    this.categoryMetadataCollection = 'categoryMetadata';
  }

  /**
   * Lazy initialization of Firestore
   */
  getDb() {
    if (!this.db) {
      this.db = getFirestore();
    }
    return this.db;
  }

  /**
   * Get all unique categories from current news sources
   * @returns {Promise<Array<string>>} Array of category names
   */
  async getCurrentCategories() {
    try {
      // Get all categories including disabled sources for complete tracking
      return await this.newsSourceService.getCategories(false);
    } catch (error) {
      console.error('Error fetching current categories:', error);
      throw new Error(`Failed to get current categories: ${error.message}`);
    }
  }

  /**
   * Get category metadata including when it was first added
   * @returns {Promise<Object>} Map of category to metadata
   */
  async getCategoryMetadata() {
    try {
      const db = this.getDb();
      const snapshot = await db.collection(this.categoryMetadataCollection).get();
      
      const metadata = {};
      snapshot.docs.forEach(doc => {
        metadata[doc.id] = doc.data();
      });
      
      return metadata;
    } catch (error) {
      console.error('Error fetching category metadata:', error);
      return {};
    }
  }

  /**
   * Update category metadata when new categories are detected
   * @param {Array<string>} newCategories - Categories to add metadata for
   * @returns {Promise<void>}
   */
  async updateCategoryMetadata(newCategories) {
    try {
      const db = this.getDb();
      const batch = db.batch();
      const timestamp = new Date().toISOString();

      for (const category of newCategories) {
        const docRef = db.collection(this.categoryMetadataCollection).doc(category);
        batch.set(docRef, {
          category,
          firstAdded: timestamp,
          lastUpdated: timestamp,
          sourceCount: 0,
          notificationSent: false
        }, { merge: true });
      }

      await batch.commit();
      console.log(`✅ Updated metadata for ${newCategories.length} categories`);
    } catch (error) {
      console.error('Error updating category metadata:', error);
      throw new Error(`Failed to update metadata: ${error.message}`);
    }
  }

  /**
   * Detect categories that have been added or removed
   * @returns {Promise<Object>} Object with added and removed categories
   */
  async detectCategoryChanges() {
    try {
      const currentCategories = await this.getCurrentCategories();
      const metadata = await this.getCategoryMetadata();
      const knownCategories = Object.keys(metadata);

      const added = currentCategories.filter(cat => !knownCategories.includes(cat));
      const removed = knownCategories.filter(cat => !currentCategories.includes(cat));

      return {
        added,
        removed,
        current: currentCategories,
        total: currentCategories.length
      };
    } catch (error) {
      console.error('Error detecting category changes:', error);
      throw new Error(`Failed to detect changes: ${error.message}`);
    }
  }

  /**
   * Synchronize category metadata with current sources
   * Creates metadata for new categories and marks removed ones
   * @returns {Promise<Object>} Sync results
   */
  async syncCategoryMetadata() {
    try {
      const changes = await this.detectCategoryChanges();
      
      if (changes.added.length === 0 && changes.removed.length === 0) {
        console.log('✅ No category changes detected');
        return {
          success: true,
          added: [],
          removed: [],
          message: 'No changes detected'
        };
      }

      // Add metadata for new categories
      if (changes.added.length > 0) {
        await this.updateCategoryMetadata(changes.added);
        console.log(`📝 Added metadata for categories: ${changes.added.join(', ')}`);
      }

      // Mark removed categories (keep metadata but mark as removed)
      if (changes.removed.length > 0) {
        const db = this.getDb();
        const batch = db.batch();
        const timestamp = new Date().toISOString();

        for (const category of changes.removed) {
          const docRef = db.collection(this.categoryMetadataCollection).doc(category);
          batch.update(docRef, {
            removed: true,
            removedAt: timestamp,
            lastUpdated: timestamp
          });
        }

        await batch.commit();
        console.log(`🗑️  Marked categories as removed: ${changes.removed.join(', ')}`);
      }

      return {
        success: true,
        added: changes.added,
        removed: changes.removed,
        message: `Added ${changes.added.length} categories, removed ${changes.removed.length} categories`
      };
    } catch (error) {
      console.error('Error syncing category metadata:', error);
      throw new Error(`Failed to sync metadata: ${error.message}`);
    }
  }

  /**
   * Get users who should be notified about new categories
   * @param {Array<string>} newCategories - Categories to notify about
   * @returns {Promise<Array>} Array of user objects to notify
   */
  async getUsersForCategoryNotification(newCategories) {
    try {
      const db = this.getDb();
      
      // Get all active subscribers who have preferences set
      const usersSnapshot = await db.collection('users')
        .where('emailVerified', '==', true)
        .get();

      const usersToNotify = [];

      for (const userDoc of usersSnapshot.docs) {
        const userData = userDoc.data();
        
        // Check if user has preferences
        const prefsDoc = await db.collection('users')
          .doc(userDoc.id)
          .collection('preferences')
          .doc('settings')
          .get();

        if (prefsDoc.exists) {
          const prefs = prefsDoc.data();
          
          // Only notify users who have subscribed and have preferences
          if (prefs.subscribed && prefs.categories && Array.isArray(prefs.categories)) {
            usersToNotify.push({
              uid: userDoc.id,
              email: userData.email,
              displayName: userData.displayName,
              currentCategories: prefs.categories,
              newCategories: newCategories
            });
          }
        }
      }

      return usersToNotify;
    } catch (error) {
      console.error('Error getting users for notification:', error);
      return [];
    }
  }

  /**
   * Send notification to users about new categories
   * @param {Array<string>} newCategories - New categories to notify about
   * @returns {Promise<Object>} Notification results
   */
  async notifyUsersAboutNewCategories(newCategories) {
    try {
      if (!newCategories || newCategories.length === 0) {
        return {
          success: true,
          notified: 0,
          message: 'No new categories to notify about'
        };
      }

      const usersToNotify = await this.getUsersForCategoryNotification(newCategories);
      
      if (usersToNotify.length === 0) {
        console.log('ℹ️  No users to notify about new categories');
        return {
          success: true,
          notified: 0,
          categories: newCategories,
          message: 'No eligible users found'
        };
      }

      // Store notifications in Firestore for later retrieval
      const db = this.getDb();
      const batch = db.batch();
      const timestamp = new Date().toISOString();

      for (const user of usersToNotify) {
        const notificationRef = db.collection('notifications').doc();
        batch.set(notificationRef, {
          userId: user.uid,
          type: 'new_categories',
          categories: newCategories,
          read: false,
          createdAt: timestamp,
          message: `New categories available: ${newCategories.join(', ')}`
        });
      }

      await batch.commit();

      // Update category metadata to mark notification as sent
      const metadataBatch = db.batch();
      for (const category of newCategories) {
        const docRef = db.collection(this.categoryMetadataCollection).doc(category);
        metadataBatch.update(docRef, {
          notificationSent: true,
          notificationSentAt: timestamp,
          notifiedUserCount: usersToNotify.length
        });
      }
      await metadataBatch.commit();

      console.log(`📧 Created notifications for ${usersToNotify.length} users about ${newCategories.length} categories`);

      return {
        success: true,
        notified: usersToNotify.length,
        categories: newCategories,
        message: `Notified ${usersToNotify.length} users about new categories`
      };
    } catch (error) {
      console.error('Error notifying users:', error);
      throw new Error(`Failed to send notifications: ${error.message}`);
    }
  }

  /**
   * Auto-add new categories to user preferences (opt-in)
   * @param {string} userId - User ID
   * @param {Array<string>} categoriesToAdd - Categories to add
   * @param {boolean} autoSubscribe - Whether to auto-subscribe user to new categories
   * @returns {Promise<Object>} Update result
   */
  async autoAddCategoriesToUser(userId, categoriesToAdd, autoSubscribe = false) {
    try {
      const db = this.getDb();
      const prefsRef = db.collection('users')
        .doc(userId)
        .collection('preferences')
        .doc('settings');

      const prefsDoc = await prefsRef.get();

      if (!prefsDoc.exists) {
        return {
          success: false,
          message: 'User preferences not found'
        };
      }

      const currentPrefs = prefsDoc.data();
      const currentCategories = currentPrefs.categories || [];

      // Only add categories that don't already exist
      const newCategories = categoriesToAdd.filter(cat => !currentCategories.includes(cat));

      if (newCategories.length === 0) {
        return {
          success: true,
          added: [],
          message: 'No new categories to add'
        };
      }

      let updateData = {
        updatedAt: new Date().toISOString()
      };

      if (autoSubscribe) {
        // Auto-add to user's categories
        updateData.categories = [...currentCategories, ...newCategories];
      } else {
        // Just store as available but don't auto-subscribe
        updateData.availableCategories = [...(currentPrefs.availableCategories || []), ...newCategories];
      }

      await prefsRef.update(updateData);

      console.log(`✅ Updated user ${userId} with ${newCategories.length} new categories (autoSubscribe: ${autoSubscribe})`);

      return {
        success: true,
        added: newCategories,
        autoSubscribed: autoSubscribe,
        message: `Added ${newCategories.length} categories to user preferences`
      };
    } catch (error) {
      console.error(`Error auto-adding categories for user ${userId}:`, error);
      throw new Error(`Failed to update user preferences: ${error.message}`);
    }
  }

  /**
   * Perform full category synchronization workflow
   * Detects changes, updates metadata, and notifies users
   * @param {boolean} notifyUsers - Whether to notify users about new categories
   * @returns {Promise<Object>} Complete sync results
   */
  async performFullSync(notifyUsers = true) {
    try {
      console.log('🔄 Starting full category synchronization...');

      // Step 1: Sync metadata and detect changes
      const syncResult = await this.syncCategoryMetadata();

      // Step 2: Notify users if there are new categories
      let notificationResult = null;
      if (notifyUsers && syncResult.added.length > 0) {
        notificationResult = await this.notifyUsersAboutNewCategories(syncResult.added);
      }

      // Step 3: Get current state
      const currentCategories = await this.getCurrentCategories();
      const metadata = await this.getCategoryMetadata();

      console.log('✅ Category synchronization complete');

      return {
        success: true,
        sync: syncResult,
        notifications: notificationResult,
        currentState: {
          totalCategories: currentCategories.length,
          categories: currentCategories,
          metadata: Object.keys(metadata).length
        },
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Error during full sync:', error);
      throw new Error(`Full sync failed: ${error.message}`);
    }
  }
}

module.exports = CategorySyncService;
