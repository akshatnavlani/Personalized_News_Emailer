/**
 * Preferences Service - Frontend API Client
 * 
 * Handles all API calls for user preference management
 * Communicates with backend at /api/user/*
 * 
 * OPTIMIZATION: Implements localStorage caching to reduce Firestore reads
 */

// Use separate base URL for preferences API (not the news API)
import { API_ORIGIN as API_BASE_URL } from '../config/api';
import { auth } from '../config/firebase';

/**
 * JSON headers plus the signed-in user's Firebase ID token. The backend
 * verifies the token and only lets users touch their own /api/user/:uid data.
 */
const authHeaders = async () => {
  const headers = { 'Content-Type': 'application/json' };
  const user = auth?.currentUser;
  if (user && typeof user.getIdToken === 'function') {
    headers.Authorization = `Bearer ${await user.getIdToken()}`;
  }
  return headers;
};

// LocalStorage cache configuration
const CACHE_PREFIX = 'newsPrefs_';
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes

/**
 * Get cached preferences from localStorage
 * @param {string} uid - User ID
 * @returns {Object|null} Cached preferences or null if expired/missing
 */
const getCachedPreferences = (uid) => {
  try {
    const cached = localStorage.getItem(`${CACHE_PREFIX}${uid}`);
    if (!cached) return null;
    
    const { data, timestamp } = JSON.parse(cached);
    if (Date.now() - timestamp > CACHE_TTL) {
      localStorage.removeItem(`${CACHE_PREFIX}${uid}`);
      return null;
    }
    
    console.log('📦 Using cached preferences (saved Firestore read)');
    return data;
  } catch (error) {
    console.error('Error reading cache:', error);
    return null;
  }
};

/**
 * Save preferences to localStorage cache
 * @param {string} uid - User ID
 * @param {Object} preferences - Preferences to cache
 */
const cachePreferences = (uid, preferences) => {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${uid}`, JSON.stringify({
      data: preferences,
      timestamp: Date.now()
    }));
  } catch (error) {
    console.error('Error caching preferences:', error);
  }
};

/**
 * Clear cached preferences
 * @param {string} uid - User ID
 */
export const clearCachedPreferences = (uid) => {
  try {
    localStorage.removeItem(`${CACHE_PREFIX}${uid}`);
  } catch (error) {
    console.error('Error clearing cache:', error);
  }
};

/**
 * Get available news categories
 * @returns {Promise<Array<string>>} List of valid categories
 */
export const getCategories = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/user/categories`, {
      method: 'GET',
      headers: await authHeaders(),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to fetch categories');
    }

    return data.data;
  } catch (error) {
    console.error('Error fetching categories:', error);
    throw error;
  }
};

/**
 * Get user preferences by UID (with localStorage cache)
 * @param {string} uid - User ID
 * @param {boolean} forceRefresh - Skip cache and fetch from server
 * @returns {Promise<Object>} User preferences
 */
export const getUserPreferences = async (uid, forceRefresh = false) => {
  if (!uid) {
    throw new Error('User ID is required');
  }

  // Check cache first unless force refresh
  if (!forceRefresh) {
    const cached = getCachedPreferences(uid);
    if (cached) return cached;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/user/preferences/${uid}`, {
      method: 'GET',
      headers: await authHeaders(),
    });

    const data = await response.json();

    if (!response.ok) {
      // Return null for 404 (user hasn't set preferences yet)
      if (response.status === 404) {
        return null;
      }
      throw new Error(data.error || 'Failed to fetch preferences');
    }

    // Cache the result
    cachePreferences(uid, data.data);
    console.log('🌐 Fetched preferences from server (cached for 30 min)');

    return data.data;
  } catch (error) {
    console.error('Error fetching user preferences:', error);
    throw error;
  }
};

/**
 * Save user preferences (create or update)
 * @param {string} uid - User ID
 * @param {Object} preferences - Preferences object
 * @returns {Promise<Object>} Saved preferences
 */
export const saveUserPreferences = async (uid, preferences) => {
  if (!uid) {
    throw new Error('User ID is required');
  }

  if (!preferences || typeof preferences !== 'object') {
    throw new Error('Preferences object is required');
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/user/preferences/${uid}`, {
      method: 'PUT',
      headers: await authHeaders(),
      body: JSON.stringify(preferences),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to save preferences');
    }

    // Update cache with new data
    cachePreferences(uid, data.data);
    console.log('💾 Preferences saved and cached');

    return data.data;
  } catch (error) {
    console.error('Error saving user preferences:', error);
    throw error;
  }
};

/**
 * Update specific preference fields
 * @param {string} uid - User ID
 * @param {Object} updates - Fields to update
 * @returns {Promise<Object>} Updated preferences
 */
export const updateUserPreferences = async (uid, updates) => {
  if (!uid) {
    throw new Error('User ID is required');
  }

  if (!updates || typeof updates !== 'object') {
    throw new Error('Updates object is required');
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/user/preferences/${uid}`, {
      method: 'PATCH',
      headers: await authHeaders(),
      body: JSON.stringify(updates),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to update preferences');
    }

    return data.data;
  } catch (error) {
    console.error('Error updating user preferences:', error);
    throw error;
  }
};

/**
 * Subscribe user to email service
 * @param {string} uid - User ID
 * @returns {Promise<Object>} Updated preferences
 */
export const subscribeUser = async (uid) => {
  if (!uid) {
    throw new Error('User ID is required');
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/user/subscribe/${uid}`, {
      method: 'POST',
      headers: await authHeaders(),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to subscribe user');
    }

    return data.data;
  } catch (error) {
    console.error('Error subscribing user:', error);
    throw error;
  }
};

/**
 * Unsubscribe user from email service
 * @param {string} uid - User ID
 * @returns {Promise<Object>} Updated preferences
 */
export const unsubscribeUser = async (uid) => {
  if (!uid) {
    throw new Error('User ID is required');
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/user/unsubscribe/${uid}`, {
      method: 'DELETE',
      headers: await authHeaders(),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to unsubscribe user');
    }

    return data.data;
  } catch (error) {
    console.error('Error unsubscribing user:', error);
    throw error;
  }
};

/**
 * Pause user subscription (temporarily stop emails)
 * @param {string} uid - User ID
 * @returns {Promise<Object>} Updated preferences with success message
 */
export const pauseSubscription = async (uid) => {
  if (!uid) {
    throw new Error('User ID is required');
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/user/preferences/${uid}/pause`, {
      method: 'POST',
      headers: await authHeaders(),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to pause subscription');
    }

    return {
      success: true,
      data: data.data,
      message: data.message
    };
  } catch (error) {
    console.error('Error pausing subscription:', error);
    throw error;
  }
};

/**
 * Resume user subscription (restart emails)
 * @param {string} uid - User ID
 * @returns {Promise<Object>} Updated preferences with success message
 */
export const resumeSubscription = async (uid) => {
  if (!uid) {
    throw new Error('User ID is required');
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/user/preferences/${uid}/resume`, {
      method: 'POST',
      headers: await authHeaders(),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to resume subscription');
    }

    return {
      success: true,
      data: data.data,
      message: data.message
    };
  } catch (error) {
    console.error('Error resuming subscription:', error);
    throw error;
  }
};

/**
 * Validate preferences object before sending to API
 * @param {Object} preferences - Preferences to validate
 * @returns {Object} Validation result {valid: boolean, errors: Array}
 */
export const validatePreferences = (preferences) => {
  const errors = [];

  // Validate categories
  if (!preferences.categories || !Array.isArray(preferences.categories)) {
    errors.push('Categories must be an array');
  } else if (preferences.categories.length === 0) {
    errors.push('At least one category must be selected');
  } else if (preferences.categories.length > 12) {
    errors.push('Maximum 12 categories allowed');
  }

  // Validate keywords
  if (preferences.keywords) {
    const keywordArray = Array.isArray(preferences.keywords) 
      ? preferences.keywords 
      : preferences.keywords.split(',').map(k => k.trim()).filter(k => k.length > 0);

    if (keywordArray.length > 20) {
      errors.push('Maximum 20 keywords allowed');
    }

    const tooLong = keywordArray.filter(k => k.length > 50);
    if (tooLong.length > 0) {
      errors.push('Each keyword must be 50 characters or less');
    }
  }

  // Validate frequency
  if (preferences.frequency && !['daily', 'weekly'].includes(preferences.frequency)) {
    errors.push('Frequency must be either "daily" or "weekly"');
  }

  // Validate delivery time
  if (preferences.deliveryTime) {
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (!timeRegex.test(preferences.deliveryTime)) {
      errors.push('Delivery time must be in HH:MM format (00:00 to 23:59)');
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
};

/**
 * Format keywords for API (convert string to array)
 * @param {string|Array} keywords - Keywords as string or array
 * @returns {Array<string>} Formatted keywords array
 */
export const formatKeywords = (keywords) => {
  if (!keywords) {
    return [];
  }

  if (Array.isArray(keywords)) {
    return keywords.map(k => String(k).trim()).filter(k => k.length > 0);
  }

  if (typeof keywords === 'string') {
    return keywords
      .split(',')
      .map(k => k.trim())
      .filter(k => k.length > 0);
  }

  return [];
};

/**
 * Parse Firestore timestamps to Date objects
 * @param {Object} preferences - Preferences with Firestore timestamps
 * @returns {Object} Preferences with parsed dates
 */
export const parsePreferencesTimestamps = (preferences) => {
  if (!preferences) return null;

  const parsed = { ...preferences };

  // Parse createdAt
  if (parsed.createdAt && parsed.createdAt._seconds) {
    parsed.createdAt = new Date(parsed.createdAt._seconds * 1000);
  }

  // Parse updatedAt
  if (parsed.updatedAt && parsed.updatedAt._seconds) {
    parsed.updatedAt = new Date(parsed.updatedAt._seconds * 1000);
  }

  // Parse lastEmailSent
  if (parsed.lastEmailSent && parsed.lastEmailSent._seconds) {
    parsed.lastEmailSent = new Date(parsed.lastEmailSent._seconds * 1000);
  }

  return parsed;
};

/**
 * Clear all cached preferences (useful for debugging/testing)
 */
export const clearAllCaches = () => {
  try {
    const keys = Object.keys(localStorage);
    const prefsKeys = keys.filter(key => key.startsWith(CACHE_PREFIX));
    prefsKeys.forEach(key => localStorage.removeItem(key));
    console.log(`🗑️ Cleared ${prefsKeys.length} cached preference entries`);
  } catch (error) {
    console.error('Error clearing caches:', error);
  }
};

export default {
  getCategories,
  getUserPreferences,
  saveUserPreferences,
  updateUserPreferences,
  subscribeUser,
  unsubscribeUser,
  pauseSubscription,
  resumeSubscription,
  validatePreferences,
  formatKeywords,
  parsePreferencesTimestamps,
  clearAllCaches,
};

/**
 * Render the user's next digest email (HTML) without sending it
 * @param {string} uid - User ID
 * @returns {Promise<{subject: string, html: string, articleCount: number, categories: string[], usingDefaults: boolean}>}
 */
export const getDigestPreview = async (uid) => {
  if (!uid) {
    throw new Error('User ID is required');
  }

  const response = await fetch(`${API_BASE_URL}/api/user/digest-preview/${uid}`, {
    method: 'GET',
    headers: await authHeaders(),
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Failed to load digest preview');
  }

  return data.data;
};
