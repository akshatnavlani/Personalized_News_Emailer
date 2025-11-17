/**
 * News Service
 * 
 * Provides methods to interact with the News API backend
 * for fetching articles from various sources (RSS feeds, database)
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/news';

/**
 * Generic API request handler with error handling
 * @param {string} endpoint - API endpoint (relative to base URL)
 * @param {Object} options - Fetch options
 * @returns {Promise<Object>} - Parsed JSON response
 */
const apiRequest = async (endpoint, options = {}) => {
  try {
    const url = `${API_BASE_URL}${endpoint}`;
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `HTTP error! status: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error(`API request failed for ${endpoint}:`, error);
    throw error;
  }
};

/**
 * Get list of all available news categories
 * @returns {Promise<Object>} - { success, categories, count }
 */
export const getCategories = async () => {
  return apiRequest('/categories');
};

/**
 * Get latest articles from all categories
 * @param {Object} options - Query parameters
 * @param {number} options.limit - Articles per category (default: 5)
 * @returns {Promise<Object>} - Latest articles grouped by category
 */
export const getLatestArticles = async (options = {}) => {
  const params = new URLSearchParams();
  if (options.limit) params.append('limit', options.limit);
  
  const query = params.toString() ? `?${params}` : '';
  return apiRequest(`/latest${query}`);
};

/**
 * Get articles from a specific category
 * @param {string} category - Category name
 * @param {Object} options - Query parameters
 * @param {number} options.limit - Number of articles to fetch (default: 10)
 * @param {string} options.source - Data source: 'auto', 'db', or 'rss' (default: 'auto')
 * @returns {Promise<Object>} - Articles from the specified category
 */
export const getArticlesByCategory = async (category, options = {}) => {
  if (!category) {
    throw new Error('Category is required');
  }

  const params = new URLSearchParams();
  if (options.limit) params.append('limit', options.limit);
  if (options.source) params.append('source', options.source);
  
  const query = params.toString() ? `?${params}` : '';
  return apiRequest(`/${category}${query}`);
};

/**
 * Get articles from multiple categories
 * @param {string[]} categories - Array of category names
 * @param {Object} options - Query parameters
 * @param {number} options.limit - Articles per category (default: 5)
 * @returns {Promise<Object>} - Articles grouped by category
 */
export const getMultipleCategories = async (categories, options = {}) => {
  if (!categories || categories.length === 0) {
    throw new Error('At least one category is required');
  }

  const params = new URLSearchParams();
  params.append('categories', categories.join(','));
  if (options.limit) params.append('limit', options.limit);
  
  return apiRequest(`/multiple/fetch?${params}`);
};

/**
 * Get recent articles from the last N hours
 * @param {Object} options - Query parameters
 * @param {number} options.hours - Number of hours to look back (1-168, default: 24)
 * @param {string} options.category - Filter by specific category (optional)
 * @param {number} options.limit - Maximum articles to return (default: 50)
 * @returns {Promise<Object>} - Recent articles with metadata
 */
export const getRecentArticles = async (options = {}) => {
  const params = new URLSearchParams();
  if (options.hours) params.append('hours', options.hours);
  if (options.category) params.append('category', options.category);
  if (options.limit) params.append('limit', options.limit);
  
  const query = params.toString() ? `?${params}` : '';
  return apiRequest(`/recent${query}`);
};

/**
 * Get articles within a specific date range
 * @param {Object} options - Query parameters
 * @param {string|Date|number} options.start - Start date (ISO string, Date object, or timestamp)
 * @param {string|Date|number} options.end - End date (ISO string, Date object, or timestamp)
 * @param {string} options.category - Filter by specific category (optional)
 * @param {number} options.limit - Maximum articles to return (default: 100)
 * @returns {Promise<Object>} - Articles within the date range
 */
export const getArticlesByDateRange = async (options = {}) => {
  if (!options.start || !options.end) {
    throw new Error('Both start and end dates are required');
  }

  const params = new URLSearchParams();
  
  // Convert dates to ISO strings if needed
  const startDate = options.start instanceof Date 
    ? options.start.toISOString() 
    : options.start;
  const endDate = options.end instanceof Date 
    ? options.end.toISOString() 
    : options.end;
  
  params.append('start', startDate);
  params.append('end', endDate);
  if (options.category) params.append('category', options.category);
  if (options.limit) params.append('limit', options.limit);
  
  return apiRequest(`/range?${params}`);
};

/**
 * Get cache statistics
 * @returns {Promise<Object>} - Cache stats including hit rate and size
 */
export const getCacheStats = async () => {
  return apiRequest('/cache/stats');
};

/**
 * Clear the cache
 * @returns {Promise<Object>} - Success status
 */
export const clearCache = async () => {
  return apiRequest('/cache/clear', {
    method: 'POST',
  });
};

/**
 * Get database statistics
 * @returns {Promise<Object>} - Article counts by category and total
 */
export const getDatabaseStats = async () => {
  return apiRequest('/database/stats');
};

/**
 * Trigger database cleanup (remove expired articles)
 * @returns {Promise<Object>} - Cleanup results
 */
export const cleanupDatabase = async () => {
  return apiRequest('/database/cleanup', {
    method: 'POST',
  });
};

/**
 * Helper function to format article date for display
 * @param {string} dateString - ISO date string
 * @returns {string} - Formatted date string
 */
export const formatArticleDate = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric' 
  });
};

/**
 * Helper function to check if article is from database or RSS
 * @param {Object} article - Article object
 * @returns {string} - 'database' or 'rss'
 */
export const getArticleSource = (article) => {
  return article.source || 'unknown';
};

/**
 * Helper function to validate date range
 * @param {Date} start - Start date
 * @param {Date} end - End date
 * @returns {Object} - { isValid, error }
 */
export const validateDateRange = (start, end) => {
  if (!start || !end) {
    return { isValid: false, error: 'Both start and end dates are required' };
  }

  const startDate = new Date(start);
  const endDate = new Date(end);

  if (isNaN(startDate.getTime())) {
    return { isValid: false, error: 'Invalid start date' };
  }

  if (isNaN(endDate.getTime())) {
    return { isValid: false, error: 'Invalid end date' };
  }

  if (startDate >= endDate) {
    return { isValid: false, error: 'Start date must be before end date' };
  }

  return { isValid: true };
};

/**
 * Helper function to validate hours parameter
 * @param {number} hours - Number of hours
 * @returns {Object} - { isValid, error }
 */
export const validateHours = (hours) => {
  const hoursNum = parseInt(hours);
  
  if (isNaN(hoursNum)) {
    return { isValid: false, error: 'Hours must be a number' };
  }

  if (hoursNum < 1 || hoursNum > 168) {
    return { isValid: false, error: 'Hours must be between 1 and 168 (7 days)' };
  }

  return { isValid: true };
};

export default {
  getCategories,
  getLatestArticles,
  getArticlesByCategory,
  getMultipleCategories,
  getRecentArticles,
  getArticlesByDateRange,
  getCacheStats,
  clearCache,
  getDatabaseStats,
  cleanupDatabase,
  formatArticleDate,
  getArticleSource,
  validateDateRange,
  validateHours,
};
