import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import * as preferencesService from '../services/preferencesService';

/**
 * Custom hook for managing user preferences
 * Provides state management, loading states, and CRUD operations
 */
export const usePreferences = () => {
  const { currentUser } = useAuth();
  const [preferences, setPreferences] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [hasPreferences, setHasPreferences] = useState(false);

  /**
   * Load available categories
   */
  const loadCategories = useCallback(async () => {
    try {
      const cats = await preferencesService.getCategories();
      setCategories(cats);
    } catch (err) {
      console.error('Failed to load categories:', err);
      setError('Failed to load available categories');
    }
  }, []);

  /**
   * Load user preferences
   */
  const loadPreferences = useCallback(async () => {
    if (!currentUser?.uid) {
      setPreferences(null);
      setHasPreferences(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const prefs = await preferencesService.getUserPreferences(currentUser.uid);
      
      if (prefs) {
        // Parse timestamps
        const parsedPrefs = preferencesService.parsePreferencesTimestamps(prefs);
        setPreferences(parsedPrefs);
        setHasPreferences(true);
      } else {
        // User hasn't set preferences yet
        setPreferences(null);
        setHasPreferences(false);
      }
    } catch (err) {
      console.error('Failed to load preferences:', err);
      setError('Failed to load your preferences');
      setPreferences(null);
      setHasPreferences(false);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  /**
   * Save preferences (create or update)
   */
  const savePreferences = useCallback(async (prefsData) => {
    if (!currentUser?.uid) {
      throw new Error('User must be logged in to save preferences');
    }

    // Validate preferences
    const validation = preferencesService.validatePreferences(prefsData);
    if (!validation.valid) {
      throw new Error(validation.errors.join(', '));
    }

    setSaving(true);
    setError(null);

    try {
      // Format keywords
      const formattedPrefs = {
        ...prefsData,
        keywords: preferencesService.formatKeywords(prefsData.keywords),
      };

      const savedPrefs = await preferencesService.saveUserPreferences(
        currentUser.uid,
        formattedPrefs
      );

      // Parse and update state
      const parsedPrefs = preferencesService.parsePreferencesTimestamps(savedPrefs);
      setPreferences(parsedPrefs);
      setHasPreferences(true);

      return parsedPrefs;
    } catch (err) {
      console.error('Failed to save preferences:', err);
      setError(err.message || 'Failed to save preferences');
      throw err;
    } finally {
      setSaving(false);
    }
  }, [currentUser]);

  /**
   * Update specific preference fields
   */
  const updatePreferences = useCallback(async (updates) => {
    if (!currentUser?.uid) {
      throw new Error('User must be logged in to update preferences');
    }

    if (!hasPreferences) {
      throw new Error('No preferences to update. Please create preferences first.');
    }

    setSaving(true);
    setError(null);

    try {
      // Format keywords if present
      const formattedUpdates = {
        ...updates,
      };

      if (updates.keywords) {
        formattedUpdates.keywords = preferencesService.formatKeywords(updates.keywords);
      }

      const updatedPrefs = await preferencesService.updateUserPreferences(
        currentUser.uid,
        formattedUpdates
      );

      // Parse and update state
      const parsedPrefs = preferencesService.parsePreferencesTimestamps(updatedPrefs);
      setPreferences(parsedPrefs);

      return parsedPrefs;
    } catch (err) {
      console.error('Failed to update preferences:', err);
      setError(err.message || 'Failed to update preferences');
      throw err;
    } finally {
      setSaving(false);
    }
  }, [currentUser, hasPreferences]);

  /**
   * Subscribe to email service
   */
  const subscribe = useCallback(async () => {
    if (!currentUser?.uid) {
      throw new Error('User must be logged in to subscribe');
    }

    setSaving(true);
    setError(null);

    try {
      const updatedPrefs = await preferencesService.subscribeUser(currentUser.uid);
      const parsedPrefs = preferencesService.parsePreferencesTimestamps(updatedPrefs);
      setPreferences(parsedPrefs);
      return parsedPrefs;
    } catch (err) {
      console.error('Failed to subscribe:', err);
      setError(err.message || 'Failed to subscribe');
      throw err;
    } finally {
      setSaving(false);
    }
  }, [currentUser]);

  /**
   * Unsubscribe from email service
   */
  const unsubscribe = useCallback(async () => {
    if (!currentUser?.uid) {
      throw new Error('User must be logged in to unsubscribe');
    }

    setSaving(true);
    setError(null);

    try {
      const updatedPrefs = await preferencesService.unsubscribeUser(currentUser.uid);
      const parsedPrefs = preferencesService.parsePreferencesTimestamps(updatedPrefs);
      setPreferences(parsedPrefs);
      return parsedPrefs;
    } catch (err) {
      console.error('Failed to unsubscribe:', err);
      setError(err.message || 'Failed to unsubscribe');
      throw err;
    } finally {
      setSaving(false);
    }
  }, [currentUser]);

  /**
   * Refresh preferences from server
   */
  const refresh = useCallback(async () => {
    await loadPreferences();
  }, [loadPreferences]);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Get default preferences
   */
  const getDefaultPreferences = useCallback(() => {
    return {
      categories: [],
      keywords: [],
      frequency: 'daily',
      deliveryTime: '08:00',
      isSubscribed: true,
      timezone: 'Asia/Kolkata',
    };
  }, []);

  // Load categories on mount
  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Load preferences when user changes
  useEffect(() => {
    if (currentUser?.uid) {
      loadPreferences();
    } else {
      setPreferences(null);
      setHasPreferences(false);
    }
  }, [currentUser, loadPreferences]);

  return {
    // State
    preferences,
    categories,
    loading,
    saving,
    error,
    hasPreferences,
    
    // Actions
    savePreferences,
    updatePreferences,
    subscribe,
    unsubscribe,
    refresh,
    clearError,
    getDefaultPreferences,
    
    // Utilities
    validatePreferences: preferencesService.validatePreferences,
    formatKeywords: preferencesService.formatKeywords,
  };
};

export default usePreferences;
