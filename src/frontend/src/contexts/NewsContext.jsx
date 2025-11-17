import { createContext, useState, useCallback, useEffect } from 'react';
import * as newsService from '../services/newsService';

const NewsContext = createContext({});

export const NewsProvider = ({ children }) => {
  // State for articles and categories
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  
  // Loading and error states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Filter states
  const [filters, setFilters] = useState({
    hours: 24,
    startDate: null,
    endDate: null,
    limit: 50,
    source: 'auto' // 'auto', 'db', or 'rss'
  });

  // Statistics
  const [cacheStats, setCacheStats] = useState(null);
  const [databaseStats, setDatabaseStats] = useState(null);

  /**
   * Fetch available categories on mount
   * Fallback to hardcoded categories if API fails (e.g., Firestore quota exceeded)
   */
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const result = await newsService.getCategories();
        if (result.success) {
          setCategories(result.categories);
        } else {
          // Fallback to hardcoded categories if API call fails
          console.warn('API categories failed, using fallback categories');
          setCategories([
            'business', 'technology', 'sports', 'entertainment', 
            'lifestyle', 'india', 'world', 'cricket', 
            'education', 'opinion', 'cities', 'astrology'
          ]);
        }
      } catch (err) {
        console.error('Failed to load categories, using fallback:', err);
        // Fallback to hardcoded categories to ensure UI remains functional
        setCategories([
          'business', 'technology', 'sports', 'entertainment', 
          'lifestyle', 'india', 'world', 'cricket', 
          'education', 'opinion', 'cities', 'astrology'
        ]);
      }
    };

    loadCategories();
  }, []);

  /**
   * Fetch latest articles from all categories
   */
  const fetchLatestArticles = useCallback(async (limit = 5) => {
    setLoading(true);
    setError(null);

    try {
      const result = await newsService.getLatestArticles({ limit });
      
      if (result.success) {
        // Flatten articles from all categories
        const allArticles = Object.values(result.categories).flat();
        setArticles(allArticles);
      } else {
        setError(result.error || 'Failed to fetch articles');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while fetching articles');
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Fetch articles from a specific category
   */
  const fetchArticlesByCategory = useCallback(async (category, options = {}) => {
    setLoading(true);
    setError(null);
    setSelectedCategory(category);

    try {
      const result = await newsService.getArticlesByCategory(category, {
        limit: options.limit || filters.limit,
        source: options.source || filters.source
      });
      
      if (result.success) {
        setArticles(result.articles);
      } else {
        setError(result.error || `Failed to fetch ${category} articles`);
      }
    } catch (err) {
      setError(err.message || 'An error occurred while fetching articles');
    } finally {
      setLoading(false);
    }
  }, [filters.limit, filters.source]);

  /**
   * Fetch articles from multiple categories
   */
  const fetchMultipleCategories = useCallback(async (categoryList, limit = 5) => {
    setLoading(true);
    setError(null);

    try {
      const result = await newsService.getMultipleCategories(categoryList, { limit });
      
      if (result.success) {
        // Flatten articles from selected categories
        const allArticles = Object.values(result.categories).flat();
        setArticles(allArticles);
      } else {
        setError(result.error || 'Failed to fetch articles');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while fetching articles');
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Fetch recent articles from the last N hours
   */
  const fetchRecentArticles = useCallback(async (hours = null, category = null) => {
    setLoading(true);
    setError(null);

    const hoursParam = hours || filters.hours;

    // Validate hours
    const validation = newsService.validateHours(hoursParam);
    if (!validation.isValid) {
      setError(validation.error);
      setLoading(false);
      return;
    }

    try {
      const options = {
        hours: hoursParam,
        limit: filters.limit
      };

      if (category) {
        options.category = category;
        setSelectedCategory(category);
      }

      const result = await newsService.getRecentArticles(options);
      
      if (result.success) {
        setArticles(result.articles);
      } else {
        setError(result.error || 'Failed to fetch recent articles');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while fetching recent articles');
    } finally {
      setLoading(false);
    }
  }, [filters.hours, filters.limit]);

  /**
   * Fetch articles within a specific date range
   */
  const fetchArticlesByDateRange = useCallback(async (startDate, endDate, category = null) => {
    setLoading(true);
    setError(null);

    // Validate date range
    const validation = newsService.validateDateRange(startDate, endDate);
    if (!validation.isValid) {
      setError(validation.error);
      setLoading(false);
      return;
    }

    try {
      const options = {
        start: startDate,
        end: endDate,
        limit: filters.limit
      };

      if (category) {
        options.category = category;
        setSelectedCategory(category);
      }

      const result = await newsService.getArticlesByDateRange(options);
      
      if (result.success) {
        setArticles(result.articles);
      } else {
        setError(result.error || 'Failed to fetch articles by date range');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while fetching articles');
    } finally {
      setLoading(false);
    }
  }, [filters.limit]);

  /**
   * Fetch cache statistics
   */
  const fetchCacheStats = useCallback(async () => {
    try {
      const result = await newsService.getCacheStats();
      if (result.success) {
        setCacheStats(result.cache);
      }
    } catch (err) {
      console.error('Failed to fetch cache stats:', err);
    }
  }, []);

  /**
   * Fetch database statistics
   */
  const fetchDatabaseStats = useCallback(async () => {
    try {
      const result = await newsService.getDatabaseStats();
      if (result.success) {
        setDatabaseStats(result.database);
      }
    } catch (err) {
      console.error('Failed to fetch database stats:', err);
    }
  }, []);

  /**
   * Clear the cache
   */
  const clearCache = useCallback(async () => {
    try {
      const result = await newsService.clearCache();
      if (result.success) {
        await fetchCacheStats(); // Refresh stats
        return true;
      }
      return false;
    } catch (err) {
      console.error('Failed to clear cache:', err);
      return false;
    }
  }, [fetchCacheStats]);

  /**
   * Cleanup expired articles from database
   */
  const cleanupDatabase = useCallback(async () => {
    try {
      const result = await newsService.cleanupDatabase();
      if (result.success) {
        await fetchDatabaseStats(); // Refresh stats
        return result;
      }
      return null;
    } catch (err) {
      console.error('Failed to cleanup database:', err);
      return null;
    }
  }, [fetchDatabaseStats]);

  /**
   * Update filters
   */
  const updateFilters = useCallback((newFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  /**
   * Clear all filters and reset to defaults
   */
  const resetFilters = useCallback(() => {
    setFilters({
      hours: 24,
      startDate: null,
      endDate: null,
      limit: 50,
      source: 'auto'
    });
    setSelectedCategory('all');
  }, []);

  /**
   * Clear error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Refresh current view (re-fetch based on current filters)
   */
  const refresh = useCallback(async () => {
    if (selectedCategory === 'all') {
      await fetchLatestArticles();
    } else if (filters.startDate && filters.endDate) {
      await fetchArticlesByDateRange(filters.startDate, filters.endDate, 
        selectedCategory !== 'all' ? selectedCategory : null);
    } else {
      await fetchRecentArticles(filters.hours, 
        selectedCategory !== 'all' ? selectedCategory : null);
    }
  }, [selectedCategory, filters, fetchLatestArticles, fetchArticlesByDateRange, fetchRecentArticles]);

  const value = {
    // State
    articles,
    categories,
    selectedCategory,
    loading,
    error,
    filters,
    cacheStats,
    databaseStats,

    // Article fetching methods
    fetchLatestArticles,
    fetchArticlesByCategory,
    fetchMultipleCategories,
    fetchRecentArticles,
    fetchArticlesByDateRange,

    // Statistics methods
    fetchCacheStats,
    fetchDatabaseStats,
    clearCache,
    cleanupDatabase,

    // Filter methods
    updateFilters,
    resetFilters,

    // Utility methods
    clearError,
    refresh,
    setSelectedCategory,
  };

  return (
    <NewsContext.Provider value={value}>
      {children}
    </NewsContext.Provider>
  );
};

export default NewsContext;
