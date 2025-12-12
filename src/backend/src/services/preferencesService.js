const { getFirestore } = require('firebase-admin/firestore');
const NewsSourceService = require('./newsSourceService');
const { getCategories: getDefaultCategories } = require('../config/rssFeeds');

/**
 * PreferencesService - Manages user email preferences in Firestore
 * 
 * Handles CRUD operations for user preferences including:
 * - Categories selection (validated against Firestore news sources)
 * - Email frequency (daily/weekly)
 * - Delivery time
 * - Keywords filtering (array of strings)
 * - Subscription status
 */
class PreferencesService {
  constructor() {
    this.db = null;
    this.newsSourceService = new NewsSourceService();
    // Start from the built-in catalogue so validation works before (or without)
    // Firestore; initialize() refreshes it from the newsSources collection.
    this.validCategories = getDefaultCategories();
    this.categoriesLoaded = false;
    
    // AGGRESSIVE CACHING: 30-minute cache to reduce Firestore reads by 90%
    this.preferencesCache = new Map();
    this.cacheTTL = 30 * 60 * 1000; // 30 minutes
    this.readCounter = 0;
    this.writeCounter = 0;
    this.cacheHits = 0;
  }

  /**
   * Initialize Firestore connection and load valid categories
   */
  async initialize() {
    if (!this.db) {
      this.db = getFirestore();
    }
    
    // Load valid categories from Firestore if not already loaded
    if (!this.categoriesLoaded) {
      await this.loadValidCategories();
    }
  }

  /**
   * Load valid categories from Firestore news sources
   */
  async loadValidCategories() {
    try {
      const categories = await this.newsSourceService.getCategories();
      if (categories.length > 0) {
        this.validCategories = categories;
      }
      this.categoriesLoaded = true;
      console.log(`📋 Loaded ${this.validCategories.length} valid categories`);
    } catch (error) {
      // Keep the built-in categories; an empty list would reject every save
      console.error('Error loading valid categories, using defaults:', error.message);
    }
  }

  /**
   * Get user preferences from Firestore (with 30-min cache)
   * @param {string} uid - User ID
   * @returns {Promise<Object|null>} User preferences or null if not found
   */
  async getUserPreferences(uid) {
    await this.initialize();
    
    // Check cache first
    const cached = this.preferencesCache.get(uid);
    if (cached && (Date.now() - cached.timestamp) < this.cacheTTL) {
      this.cacheHits++;
      if (this.cacheHits % 10 === 0) {
        console.log(`💾 Cache hit #${this.cacheHits} - Saved Firestore reads: ${this.cacheHits * 2}`);
      }
      return cached.data;
    }
    
    try {
      // Get user document for email and displayName
      const userDocRef = this.db.collection('users').doc(uid);
      const userDoc = await userDocRef.get();
      this.readCounter++;
      
      // Get preferences document
      const preferencesDocRef = userDocRef.collection('preferences').doc('settings');
      const preferencesDoc = await preferencesDocRef.get();
      this.readCounter++;
      
      if (!preferencesDoc.exists) {
        return null;
      }
      
      // Combine user info with preferences
      const userData = userDoc.exists ? userDoc.data() : {};
      
      const preferences = {
        uid,
        email: userData.email,
        displayName: userData.displayName,
        ...preferencesDoc.data()
      };
      
      // Cache the result
      this.preferencesCache.set(uid, {
        data: preferences,
        timestamp: Date.now()
      });
      
      if (this.readCounter % 50 === 0) {
        console.log(`📊 Firestore Usage - Reads: ${this.readCounter}, Writes: ${this.writeCounter}, Cache hits: ${this.cacheHits}`);
      }
      
      return preferences;
    } catch (error) {
      console.error('Error fetching user preferences:', error);
      throw new Error('Failed to fetch user preferences');
    }
  }

  /**
   * Save or update user preferences
   * @param {string} uid - User ID
   * @param {Object} preferences - User preferences object
   * @returns {Promise<Object>} Saved preferences
   */
  async saveUserPreferences(uid, preferences) {
    await this.initialize();
    
    // Validate outside the try below so the caller sees the real message
    // (the route maps validation errors to 400)
    try {
      this.validatePreferences(preferences);
    } catch (validationError) {
      validationError.statusCode = 400;
      throw validationError;
    }

    try {
      
      // Invalidate cache for this user
      this.preferencesCache.delete(uid);
      
      const timestamp = new Date();
      const docRef = this.db.collection('users').doc(uid).collection('preferences').doc('settings');
      
      // Check if preferences exist
      const existingDoc = await docRef.get();
      this.readCounter++;
      const isNew = !existingDoc.exists;
      
      // Convert keywords to array if it's a string
      let keywordsArray = [];
      if (preferences.keywords) {
        if (typeof preferences.keywords === 'string') {
          keywordsArray = preferences.keywords
            .split(',')
            .map(k => k.trim())
            .filter(k => k.length > 0);
        } else if (Array.isArray(preferences.keywords)) {
          keywordsArray = preferences.keywords.map(k => String(k).trim()).filter(k => k.length > 0);
        }
      }

      // Handle sources array (filter by specific news providers)
      let sourcesArray = [];
      if (preferences.sources) {
        if (typeof preferences.sources === 'string') {
          sourcesArray = preferences.sources
            .split(',')
            .map(s => s.trim().toLowerCase())
            .filter(s => s.length > 0);
        } else if (Array.isArray(preferences.sources)) {
          sourcesArray = preferences.sources.map(s => String(s).trim().toLowerCase()).filter(s => s.length > 0);
        }
      }

      const preferencesData = {
        categories: preferences.categories || [],
        sources: sourcesArray, // Array of source providers (e.g., ['hindustan_times', 'indian_express'])
        frequency: preferences.frequency || 'daily',
        deliveryTime: preferences.deliveryTime || '08:00',
        keywords: keywordsArray,
        articleCount: preferences.articleCount || 10, // Default: 10 articles
        isSubscribed: preferences.isSubscribed !== undefined ? preferences.isSubscribed : true,
        timezone: preferences.timezone || 'Asia/Kolkata',
        updatedAt: timestamp
      };
      
      // Add createdAt only for new documents
      if (isNew) {
        preferencesData.createdAt = timestamp;
        preferencesData.lastEmailSent = null;
      }
      
      await docRef.set(preferencesData, { merge: true });
      this.writeCounter++;
      
      if (this.writeCounter % 10 === 0) {
        console.log(`💾 Firestore Writes: ${this.writeCounter} (Optimize: batch updates to reduce costs)`);
      }
      
      return {
        uid,
        ...preferencesData
      };
    } catch (error) {
      console.error('Error saving user preferences:', error);
      throw new Error('Failed to save user preferences');
    }
  }

  /**
   * Update specific preference fields
   * @param {string} uid - User ID
   * @param {Object} updates - Fields to update
   * @returns {Promise<Object>} Updated preferences
   */
  async updateUserPreferences(uid, updates) {
    await this.initialize();
    
    try {
      const docRef = this.db.collection('users').doc(uid).collection('preferences').doc('settings');
      const doc = await docRef.get();
      
      if (!doc.exists) {
        throw new Error('User preferences not found');
      }
      
      const timestamp = new Date();
      const updateData = {
        ...updates,
        updatedAt: timestamp
      };
      
      await docRef.update(updateData);
      this.preferencesCache.delete(uid);
      
      const updatedDoc = await docRef.get();
      return {
        uid,
        ...updatedDoc.data()
      };
    } catch (error) {
      console.error('Error updating user preferences:', error);
      // Let the route turn "not found" into a 404
      if (error.message === 'User preferences not found') throw error;
      throw new Error('Failed to update user preferences');
    }
  }

  /**
   * Subscribe user to email service
   * @param {string} uid - User ID
   * @returns {Promise<Object>} Updated preferences
   */
  async subscribeUser(uid) {
    return this.updateUserPreferences(uid, { isSubscribed: true });
  }

  /**
   * Unsubscribe user from email service
   * @param {string} uid - User ID
   * @returns {Promise<Object>} Updated preferences
   */
  async unsubscribeUser(uid) {
    return this.updateUserPreferences(uid, { isSubscribed: false });
  }

  /**
   * Pause user subscription (alias for unsubscribe)
   * Temporarily stops email delivery without losing preferences
   * @param {string} uid - User ID
   * @returns {Promise<Object>} Updated preferences
   */
  async pauseSubscription(uid) {
    return this.updateUserPreferences(uid, { isSubscribed: false });
  }

  /**
   * Resume user subscription (alias for subscribe)
   * Reactivates email delivery for paused subscriptions
   * @param {string} uid - User ID
   * @returns {Promise<Object>} Updated preferences
   */
  async resumeSubscription(uid) {
    return this.updateUserPreferences(uid, { isSubscribed: true });
  }

  /**
   * Update last email sent timestamp
   * @param {string} uid - User ID
   * @returns {Promise<void>}
   */
  async updateLastEmailSent(uid) {
    this.initialize();
    
    try {
      const docRef = this.db.collection('users').doc(uid).collection('preferences').doc('settings');
      await docRef.update({
        lastEmailSent: new Date(),
        updatedAt: new Date()
      });
    } catch (error) {
      console.error('Error updating last email sent:', error);
      throw new Error('Failed to update last email sent timestamp');
    }
  }

  /**
   * Get all subscribed users
   * @returns {Promise<Array>} List of subscribed users with preferences
   */
  async getSubscribedUsers() {
    await this.initialize();
    
    try {
      const usersSnapshot = await this.db.collection('users').get();
      const subscribedUsers = [];
      
      for (const userDoc of usersSnapshot.docs) {
        const uid = userDoc.id;
        const userData = userDoc.data();
        const preferencesDoc = await userDoc.ref.collection('preferences').doc('settings').get();
        
        if (preferencesDoc.exists) {
          const preferences = preferencesDoc.data();
          
          if (preferences.isSubscribed) {
            subscribedUsers.push({
              uid,
              email: userData.email,
              displayName: userData.displayName || userData.email?.split('@')[0] || 'User',
              preferences
            });
          }
        }
      }
      
      return subscribedUsers;
    } catch (error) {
      console.error('Error fetching subscribed users:', error);
      throw new Error('Failed to fetch subscribed users');
    }
  }

  /**
   * Delete user preferences
   * @param {string} uid - User ID
   * @returns {Promise<void>}
   */
  async deleteUserPreferences(uid) {
    await this.initialize();
    
    try {
      const docRef = this.db.collection('users').doc(uid).collection('preferences').doc('settings');
      await docRef.delete();
      this.preferencesCache.delete(uid);
    } catch (error) {
      console.error('Error deleting user preferences:', error);
      throw new Error('Failed to delete user preferences');
    }
  }

  /**
   * Validate preferences object
   * @param {Object} preferences - Preferences to validate
   * @throws {Error} If validation fails
   */
  validatePreferences(preferences) {
    // Validate categories
    if (preferences.categories) {
      if (!Array.isArray(preferences.categories)) {
        throw new Error('Categories must be an array');
      }
      
      // Check minimum selection
      if (preferences.categories.length === 0) {
        throw new Error('At least one category must be selected');
      }
      
      // Validate each category against RSS feeds
      const invalidCategories = preferences.categories.filter(
        cat => !this.validCategories.includes(cat)
      );
      
      if (invalidCategories.length > 0) {
        throw new Error(
          `Invalid categories: ${invalidCategories.join(', ')}. ` +
          `Valid categories are: ${this.validCategories.join(', ')}`
        );
      }
      
      // Check maximum selection (all 12 categories)
      if (preferences.categories.length > this.validCategories.length) {
        throw new Error(`Maximum ${this.validCategories.length} categories allowed`);
      }
    }
    
    // Validate frequency
    if (preferences.frequency && !['daily', 'weekly'].includes(preferences.frequency)) {
      throw new Error('Frequency must be either "daily" or "weekly"');
    }
    
    // Validate delivery time format (HH:MM)
    if (preferences.deliveryTime) {
      const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
      if (!timeRegex.test(preferences.deliveryTime)) {
        throw new Error('Delivery time must be in HH:MM format (00:00 to 23:59)');
      }
    }
    
    // Validate keywords
    if (preferences.keywords) {
      let keywordsArray = [];
      
      // Accept both string and array
      if (typeof preferences.keywords === 'string') {
        keywordsArray = preferences.keywords
          .split(',')
          .map(k => k.trim())
          .filter(k => k.length > 0);
      } else if (Array.isArray(preferences.keywords)) {
        keywordsArray = preferences.keywords;
      } else {
        throw new Error('Keywords must be a string or array of strings');
      }
      
      // Validate keyword count
      if (keywordsArray.length > 20) {
        throw new Error('Maximum 20 keywords allowed');
      }
      
      // Validate individual keyword length
      const tooLong = keywordsArray.filter(k => k.length > 50);
      if (tooLong.length > 0) {
        throw new Error('Each keyword must be 50 characters or less');
      }
      
      // Check for duplicates (case-insensitive)
      const lowerKeywords = keywordsArray.map(k => k.toLowerCase());
      const duplicates = lowerKeywords.filter((k, idx) => lowerKeywords.indexOf(k) !== idx);
      if (duplicates.length > 0) {
        throw new Error(`Duplicate keywords found: ${duplicates.join(', ')}`);
      }
    }
    
    // Validate article count
    if (preferences.articleCount !== undefined) {
      const count = parseInt(preferences.articleCount);
      
      if (isNaN(count)) {
        throw new Error('Article count must be a number');
      }
      
      if (count < 1 || count > 50) {
        throw new Error('Article count must be between 1 and 50');
      }
    }
    
    // Validate isSubscribed
    if (preferences.isSubscribed !== undefined && typeof preferences.isSubscribed !== 'boolean') {
      throw new Error('isSubscribed must be a boolean');
    }
    
    // Validate timezone (basic check)
    if (preferences.timezone && typeof preferences.timezone !== 'string') {
      throw new Error('Timezone must be a string');
    }
  }
  
  /**
   * Get valid categories from RSS feeds
   * @returns {Array<string>} List of valid category keys
   */
  getValidCategories() {
    return [...this.validCategories];
  }

  /**
   * Get user statistics (for admin/debugging)
   * @returns {Promise<Object>} Statistics about users and preferences
   */
  async getUserStatistics() {
    this.initialize();
    
    try {
      const usersSnapshot = await this.db.collection('users').get();
      let totalUsers = 0;
      let subscribedUsers = 0;
      let dailyUsers = 0;
      let weeklyUsers = 0;
      
      for (const userDoc of usersSnapshot.docs) {
        totalUsers++;
        const preferencesDoc = await userDoc.ref.collection('preferences').doc('settings').get();
        
        if (preferencesDoc.exists) {
          const preferences = preferencesDoc.data();
          
          if (preferences.isSubscribed) {
            subscribedUsers++;
            
            if (preferences.frequency === 'daily') {
              dailyUsers++;
            } else if (preferences.frequency === 'weekly') {
              weeklyUsers++;
            }
          }
        }
      }
      
      return {
        totalUsers,
        subscribedUsers,
        unsubscribedUsers: totalUsers - subscribedUsers,
        dailyUsers,
        weeklyUsers
      };
    } catch (error) {
      console.error('Error fetching user statistics:', error);
      throw new Error('Failed to fetch user statistics');
    }
  }
}

// Export singleton instance
const preferencesService = new PreferencesService();
module.exports = preferencesService;
