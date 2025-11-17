const Parser = require('rss-parser');
const { getFeedUrl, isValidCategory, getAllFeeds } = require('../config/rssFeeds');

/**
 * RSS Service for fetching news articles from multiple RSS sources
 * Updated to support dynamic sources from Firestore with fallback to legacy config
 */
class RSSService {
  constructor() {
    this.parser = new Parser({
      customFields: {
        item: [
          ['media:content', 'media'],
          ['content:encoded', 'contentEncoded'],
          ['description', 'description']
        ]
      },
      timeout: 10000 // 10 second timeout
    });
  }

  /**
   * Parse a single RSS feed
   * @param {string} url - RSS feed URL
   * @returns {Promise<Object>} Parsed feed data
   */
  async parseFeed(url) {
    try {
      const feed = await this.parser.parseURL(url);
      return {
        success: true,
        data: feed
      };
    } catch (error) {
      console.error(`Error parsing feed ${url}:`, error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Fetch articles from multiple sources (new dynamic version)
   * @param {Array<Object>} sources - Array of source objects with {id, name, url, category, source}
   * @param {number} limit - Maximum number of articles to return per source
   * @returns {Promise<Object>} Articles and metadata
   */
  async fetchArticlesFromSources(sources, limit = 10) {
    if (!sources || sources.length === 0) {
      return {
        success: false,
        error: 'No sources provided'
      };
    }

    const allArticles = [];
    const errors = [];
    const sourceMetadata = [];

    // Fetch from all sources in parallel
    const fetchPromises = sources.map(async (source) => {
      try {
        const result = await this.parseFeed(source.url);
        
        if (result.success) {
          const articles = this.processArticles(
            result.data.items, 
            source.category, 
            source.source,
            source.name,
            limit
          );
          
          return {
            sourceId: source.id,
            sourceName: source.name,
            feedTitle: result.data.title,
            feedLink: result.data.link,
            articles,
            success: true
          };
        } else {
          errors.push(`${source.name}: ${result.error}`);
          return { success: false, sourceId: source.id };
        }
      } catch (error) {
        errors.push(`${source.name}: ${error.message}`);
        return { success: false, sourceId: source.id };
      }
    });

    const results = await Promise.all(fetchPromises);

    // Collect all successful articles
    results.forEach(result => {
      if (result.success) {
        allArticles.push(...result.articles);
        sourceMetadata.push({
          sourceId: result.sourceId,
          sourceName: result.sourceName,
          feedTitle: result.feedTitle,
          feedLink: result.feedLink,
          articleCount: result.articles.length
        });
      }
    });

    return {
      success: allArticles.length > 0,
      articles: allArticles,
      sourceMetadata,
      totalArticles: allArticles.length,
      totalSources: sourceMetadata.length,
      errors: errors.length > 0 ? errors : null,
      fetchedAt: new Date().toISOString()
    };
  }

  /**
   * Fetch articles from a specific category (supports both legacy and new API)
   * @param {string} category - Category key (e.g., 'business', 'sports')
   * @param {number} limit - Maximum number of articles to return
   * @param {Array<Object>} sources - Optional array of source objects (if not provided, uses legacy RSS feeds)
   * @returns {Promise<Object>} Articles and metadata
   */
  async fetchArticlesByCategory(category, limit = 10, sources = null) {
    // Legacy mode: Use hardcoded RSS feeds if sources not provided
    if (!sources) {
      if (!isValidCategory(category)) {
        return {
          success: false,
          error: `Invalid category: ${category}`
        };
      }

      const feedUrl = getFeedUrl(category);
      const result = await this.parseFeed(feedUrl);

      if (!result.success) {
        return result;
      }

      const articles = this.processArticles(
        result.data.items, 
        category, 
        'hindustan_times',
        'Hindustan Times',
        limit
      );

      return {
        success: true,
        category,
        feedTitle: result.data.title,
        feedLink: result.data.link,
        articles,
        count: articles.length,
        fetchedAt: new Date().toISOString()
      };
    }

    // New mode: Use Firestore sources
    const categorySources = sources.filter(s => s.category === category);
    
    if (categorySources.length === 0) {
      return {
        success: false,
        error: `No sources found for category: ${category}`
      };
    }

    const result = await this.fetchArticlesFromSources(categorySources, limit);

    return {
      success: result.success,
      category,
      articles: result.articles || [],
      sourceMetadata: result.sourceMetadata || [],
      count: result.totalArticles || 0,
      errors: result.errors,
      fetchedAt: result.fetchedAt
    };
  }


  /**
   * Fetch articles from multiple categories (supports both legacy and new API)
   * @param {Array<string>} categories - Array of category keys
   * @param {Array<Object>} sources - Array of all available source objects (optional for legacy mode)
   * @param {number} limitPerCategory - Max articles per category
   * @returns {Promise<Object>} Articles grouped by category
   */
  async fetchMultipleCategories(categories, sources = null, limitPerCategory = 10) {
    // Handle legacy API signature: fetchMultipleCategories(categories, limitPerCategory)
    if (typeof sources === 'number') {
      limitPerCategory = sources;
      sources = null;
    }

    // Legacy mode: Use hardcoded RSS feeds
    if (!sources) {
      const results = {};
      const errors = [];

      for (const category of categories) {
        if (!isValidCategory(category)) {
          errors.push(`Invalid category: ${category}`);
          continue;
        }

        const result = await this.fetchArticlesByCategory(category, limitPerCategory);
        
        if (result.success) {
          results[category] = result;
        } else {
          errors.push(`${category}: ${result.error}`);
        }
      }

      return {
        success: Object.keys(results).length > 0,
        results,
        errors: errors.length > 0 ? errors : null,
        fetchedAt: new Date().toISOString()
      };
    }

    // New mode: Use Firestore sources
    const results = {};
    const errors = [];

    for (const category of categories) {
      const categorySources = sources.filter(s => s.category === category);
      
      if (categorySources.length === 0) {
        errors.push(`No sources found for category: ${category}`);
        continue;
      }

      const result = await this.fetchArticlesByCategory(category, limitPerCategory, sources);
      
      if (result.success) {
        results[category] = result;
      } else {
        errors.push(`${category}: ${result.error}`);
      }
    }

    return {
      success: Object.keys(results).length > 0,
      results,
      errors: errors.length > 0 ? errors : null,
      fetchedAt: new Date().toISOString()
    };
  }

  /**
   * Fetch articles from all available categories (supports both legacy and new API)
   * @param {Array<Object>} sources - Array of all source objects (optional for legacy mode)
   * @param {number} limitPerCategory - Max articles per category
   * @returns {Promise<Object>} All articles grouped by category
   */
  async fetchAllCategories(sources = null, limitPerCategory = 5) {
    // Handle legacy API signature: fetchAllCategories(limitPerCategory)
    if (typeof sources === 'number') {
      limitPerCategory = sources;
      sources = null;
    }

    // Legacy mode: Use hardcoded RSS feeds
    if (!sources) {
      const feeds = getAllFeeds();
      const categories = Object.keys(feeds);
      return this.fetchMultipleCategories(categories, limitPerCategory);
    }

    // New mode: Use Firestore sources
    if (sources.length === 0) {
      return {
        success: false,
        error: 'No sources provided',
        results: {},
        errors: ['No sources available'],
        fetchedAt: new Date().toISOString()
      };
    }

    // Get unique categories from sources
    const categories = [...new Set(sources.map(s => s.category))];
    return this.fetchMultipleCategories(categories, sources, limitPerCategory);
  }

  /**
   * Process and normalize article data
   * @param {Array} items - Raw RSS items
   * @param {string} category - Category key
   * @param {string} source - Source provider (e.g., 'hindustan_times', 'indian_express')
   * @param {string} sourceName - Human-readable source name
   * @param {number} limit - Maximum number to process
   * @returns {Array} Processed articles
   */
  processArticles(items, category, source, sourceName, limit) {
    return items.slice(0, limit).map(item => {
      // Extract image URL from media content or description
      let imageUrl = null;
      
      if (item.media && item.media.$) {
        imageUrl = item.media.$.url;
      } else if (item.enclosure && item.enclosure.url) {
        imageUrl = item.enclosure.url;
      } else if (item.description) {
        // Try to extract image from description HTML
        const imgMatch = item.description.match(/<img[^>]+src="([^">]+)"/);
        if (imgMatch) {
          imageUrl = imgMatch[1];
        }
      }

      return {
        title: item.title || 'No title',
        link: item.link || '',
        pubDate: item.pubDate || item.isoDate || new Date().toISOString(),
        author: item.creator || item.author || sourceName,
        description: this.cleanDescription(item.description || item.contentSnippet || ''),
        category: category,
        guid: item.guid || item.link,
        imageUrl: imageUrl,
        source: sourceName,
        sourceProvider: source
      };
    });
  }

  /**
   * Clean HTML from description and limit length
   * @param {string} description - Raw description
   * @returns {string} Cleaned description
   */
  cleanDescription(description) {
    // Remove HTML tags
    let cleaned = description.replace(/<[^>]*>/g, '');
    
    // Decode HTML entities
    cleaned = cleaned
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
    
    // Limit length to 300 characters
    if (cleaned.length > 300) {
      cleaned = cleaned.substring(0, 297) + '...';
    }
    
    return cleaned.trim();
  }

  /**
   * Get feed metadata without fetching articles
   * @param {Object} source - Source object with url
   * @returns {Promise<Object>} Feed metadata
   */
  async getFeedMetadata(source) {
    if (!source || !source.url) {
      return {
        success: false,
        error: 'Invalid source object - url is required'
      };
    }

    const result = await this.parseFeed(source.url);

    if (!result.success) {
      return result;
    }

    return {
      success: true,
      sourceId: source.id,
      sourceName: source.name,
      category: source.category,
      title: result.data.title,
      description: result.data.description,
      link: result.data.link,
      lastBuildDate: result.data.lastBuildDate,
      imageUrl: result.data.image?.url || null
    };
  }
}

module.exports = RSSService;
