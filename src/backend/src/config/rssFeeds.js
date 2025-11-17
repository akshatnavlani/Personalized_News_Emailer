/**
 * RSS Feed Configuration for Hindustan Times
 * Organized by category for user preference support
 */

const RSS_FEEDS = {
  business: {
    name: 'Business',
    url: 'https://www.hindustantimes.com/feeds/rss/business/rssfeed.xml',
    category: 'business'
  },
  technology: {
    name: 'Technology',
    url: 'https://www.hindustantimes.com/feeds/rss/technology/rssfeed.xml',
    category: 'technology'
  },
  sports: {
    name: 'Sports',
    url: 'https://www.hindustantimes.com/feeds/rss/sports/rssfeed.xml',
    category: 'sports'
  },
  entertainment: {
    name: 'Entertainment',
    url: 'https://www.hindustantimes.com/feeds/rss/entertainment/rssfeed.xml',
    category: 'entertainment'
  },
  lifestyle: {
    name: 'Lifestyle',
    url: 'https://www.hindustantimes.com/feeds/rss/lifestyle/rssfeed.xml',
    category: 'lifestyle'
  },
  india: {
    name: 'India News',
    url: 'https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml',
    category: 'india'
  },
  world: {
    name: 'World News',
    url: 'https://www.hindustantimes.com/feeds/rss/world-news/rssfeed.xml',
    category: 'world'
  },
  cricket: {
    name: 'Cricket',
    url: 'https://www.hindustantimes.com/feeds/rss/cricket/rssfeed.xml',
    category: 'cricket'
  },
  education: {
    name: 'Education',
    url: 'https://www.hindustantimes.com/feeds/rss/education/rssfeed.xml',
    category: 'education'
  },
  opinion: {
    name: 'Opinion',
    url: 'https://www.hindustantimes.com/feeds/rss/opinion/rssfeed.xml',
    category: 'opinion'
  },
  cities: {
    name: 'Cities',
    url: 'https://www.hindustantimes.com/feeds/rss/cities/rssfeed.xml',
    category: 'cities'
  },
  astrology: {
    name: 'Astrology',
    url: 'https://www.hindustantimes.com/feeds/rss/astrology/rssfeed.xml',
    category: 'astrology'
  }
};

/**
 * Get all available categories
 * @returns {Array<string>} List of category keys
 */
const getCategories = () => {
  return Object.keys(RSS_FEEDS);
};

/**
 * Get feed URL by category
 * @param {string} category - Category key
 * @returns {string|null} Feed URL or null if not found
 */
const getFeedUrl = (category) => {
  return RSS_FEEDS[category]?.url || null;
};

/**
 * Get all feed configurations
 * @returns {Object} All RSS feeds
 */
const getAllFeeds = () => {
  return RSS_FEEDS;
};

/**
 * Check if category exists
 * @param {string} category - Category key
 * @returns {boolean} True if category exists
 */
const isValidCategory = (category) => {
  return category in RSS_FEEDS;
};

module.exports = {
  RSS_FEEDS,
  CATEGORIES: RSS_FEEDS, // Alias for backward compatibility with scheduler
  getCategories,
  getFeedUrl,
  getAllFeeds,
  isValidCategory
};
