/**
 * RSS Feed Configuration
 *
 * 12 categories, one curated feed each. Every URL was checked on 2025-12-02
 * and returned valid RSS with same-day items. Hindustan Times stays the main
 * source; categories where its feed was thin (business: 3 items, technology: 8,
 * opinion: 7) now use The Hindu, which returns 60 items per feed.
 *
 * This file is the default catalogue. Admins can manage sources in the
 * Firestore `newsSources` collection; when Firestore is not configured or the
 * collection is empty, NewsSourceService falls back to this list.
 */

const HT = { source: 'hindustan_times', sourceName: 'Hindustan Times' };
const HINDU = { source: 'the_hindu', sourceName: 'The Hindu' };

const RSS_FEEDS = {
  business: {
    name: 'Business',
    url: 'https://www.thehindu.com/business/feeder/default.rss',
    category: 'business',
    ...HINDU
  },
  technology: {
    name: 'Technology',
    url: 'https://www.thehindu.com/sci-tech/technology/feeder/default.rss',
    category: 'technology',
    ...HINDU
  },
  sports: {
    name: 'Sports',
    url: 'https://www.hindustantimes.com/feeds/rss/sports/rssfeed.xml',
    category: 'sports',
    ...HT
  },
  entertainment: {
    name: 'Entertainment',
    url: 'https://www.hindustantimes.com/feeds/rss/entertainment/rssfeed.xml',
    category: 'entertainment',
    ...HT
  },
  lifestyle: {
    name: 'Lifestyle',
    url: 'https://www.hindustantimes.com/feeds/rss/lifestyle/rssfeed.xml',
    category: 'lifestyle',
    ...HT
  },
  india: {
    name: 'India News',
    url: 'https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml',
    category: 'india',
    ...HT
  },
  world: {
    name: 'World News',
    url: 'https://www.hindustantimes.com/feeds/rss/world-news/rssfeed.xml',
    category: 'world',
    ...HT
  },
  cricket: {
    name: 'Cricket',
    url: 'https://www.hindustantimes.com/feeds/rss/cricket/rssfeed.xml',
    category: 'cricket',
    ...HT
  },
  education: {
    name: 'Education',
    url: 'https://www.hindustantimes.com/feeds/rss/education/rssfeed.xml',
    category: 'education',
    ...HT
  },
  opinion: {
    name: 'Opinion',
    url: 'https://www.thehindu.com/opinion/feeder/default.rss',
    category: 'opinion',
    ...HINDU
  },
  cities: {
    name: 'Cities',
    url: 'https://www.hindustantimes.com/feeds/rss/cities/rssfeed.xml',
    category: 'cities',
    ...HT
  },
  astrology: {
    name: 'Astrology',
    url: 'https://www.hindustantimes.com/feeds/rss/astrology/rssfeed.xml',
    category: 'astrology',
    ...HT
  }
};

/**
 * Get all available categories
 * @returns {Array<string>} List of category keys
 */
const getCategories = () => Object.keys(RSS_FEEDS);

/**
 * Get feed URL by category
 * @param {string} category - Category key
 * @returns {string|null} Feed URL or null if not found
 */
const getFeedUrl = (category) => RSS_FEEDS[category]?.url || null;

/**
 * Get full feed config by category
 * @param {string} category - Category key
 * @returns {Object|null}
 */
const getFeed = (category) => RSS_FEEDS[category] || null;

/**
 * Get all feed configurations
 * @returns {Object} All RSS feeds
 */
const getAllFeeds = () => RSS_FEEDS;

/**
 * Check if category exists
 * @param {string} category - Category key
 * @returns {boolean} True if category exists
 */
const isValidCategory = (category) =>
  Object.prototype.hasOwnProperty.call(RSS_FEEDS, category);

/**
 * The catalogue in the same shape as Firestore `newsSources` documents,
 * used as the fallback source list.
 * @returns {Array<Object>}
 */
const getDefaultSources = () =>
  Object.entries(RSS_FEEDS).map(([key, feed]) => ({
    id: `default_${key}`,
    name: `${feed.sourceName} - ${feed.name}`,
    url: feed.url,
    category: feed.category,
    source: feed.source,
    enabled: true,
    isDefault: true
  }));

module.exports = {
  RSS_FEEDS,
  CATEGORIES: RSS_FEEDS, // Alias for backward compatibility with scheduler
  getCategories,
  getFeedUrl,
  getFeed,
  getAllFeeds,
  isValidCategory,
  getDefaultSources
};
