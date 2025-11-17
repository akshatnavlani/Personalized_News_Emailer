const RSSService = require('./rssService');
const NewsSourceService = require('./newsSourceService');
const { format } = require('date-fns');

/**
 * NewsAggregatorService - Aggregates and filters news based on user preferences
 * 
 * Fetches articles from RSS feeds stored in Firestore, filters by keywords, 
 * removes duplicates, and prepares data for email digests
 */
class NewsAggregatorService {
  constructor() {
    this.rssService = new RSSService();
    this.newsSourceService = new NewsSourceService();
  }

  /**
   * Fetch articles for a specific user based on their preferences
   * @param {Object} preferences - User preferences object
   * @param {Array<string>} preferences.categories - Selected categories
   * @param {Array<string>} preferences.sources - Selected source providers (optional)
   * @param {Array<string>} preferences.keywords - Keywords array (optional)
   * @param {number} limit - Maximum total articles to return
   * @returns {Promise<Array>} Filtered and sorted articles
   */
  async fetchArticlesForUser(preferences, limit = 20) {
    try {
      // Validate preferences
      if (!preferences || !preferences.categories || preferences.categories.length === 0) {
        throw new Error('User preferences must include at least one category');
      }

      console.log(`📰 Fetching articles for categories:`, preferences.categories);
      if (preferences.sources && preferences.sources.length > 0) {
        console.log(`📰 Filtering by sources:`, preferences.sources);
      }

      // Fetch enabled news sources from Firestore
      let allSources = await this.newsSourceService.getAllSources({ enabledOnly: true });
      
      if (!allSources || allSources.length === 0) {
        throw new Error('No enabled news sources found in Firestore');
      }

      // Filter by selected sources if specified
      if (preferences.sources && Array.isArray(preferences.sources) && preferences.sources.length > 0) {
        allSources = allSources.filter(source => 
          preferences.sources.includes(source.source.toLowerCase())
        );
        console.log(`📡 Filtered to ${allSources.length} sources from selected providers`);
      }

      console.log(`📡 Using ${allSources.length} enabled news sources`);

      // Fetch articles from all selected categories using Firestore sources
      const articlesPerCategory = Math.ceil(limit / preferences.categories.length);
      const result = await this.rssService.fetchMultipleCategories(
        preferences.categories,
        allSources,
        articlesPerCategory + 5 // Fetch extra to account for filtering
      );

      if (!result.success) {
        throw new Error('Failed to fetch articles from RSS feeds');
      }

      // Combine articles from all categories
      let allArticles = [];
      for (const category in result.results) {
        const categoryData = result.results[category];
        if (categoryData.success && categoryData.articles) {
          allArticles.push(...categoryData.articles);
        }
      }

      console.log(`📊 Total articles fetched: ${allArticles.length}`);

      // Filter by keywords if provided (array format)
      if (preferences.keywords && Array.isArray(preferences.keywords) && preferences.keywords.length > 0) {
        allArticles = this.filterByKeywordsArray(allArticles, preferences.keywords);
        console.log(`🔍 Articles after keyword filtering: ${allArticles.length}`);
      }

      // Remove duplicates
      allArticles = this.removeDuplicates(allArticles);
      console.log(`🔄 Articles after deduplication: ${allArticles.length}`);

      // Sort by publication date (newest first)
      allArticles = this.sortByDate(allArticles);

      // Limit to requested number
      allArticles = allArticles.slice(0, limit);

      // Format articles for email template
      const formattedArticles = this.formatForEmail(allArticles);

      console.log(`✅ Final articles for email: ${formattedArticles.length}`);

      return formattedArticles;

    } catch (error) {
      console.error('❌ Error in fetchArticlesForUser:', error.message);
      throw error;
    }
  }

  /**
   * Filter articles by keywords array (new format)
   * @param {Array} articles - Array of articles
   * @param {Array<string>} keywords - Array of keywords
   * @returns {Array} Filtered articles
   */
  filterByKeywordsArray(articles, keywords) {
    if (!keywords || !Array.isArray(keywords) || keywords.length === 0) {
      return articles;
    }

    // Convert keywords to lowercase for case-insensitive matching
    const keywordList = keywords.map(k => k.toLowerCase().trim());

    if (keywordList.length === 0) {
      return articles;
    }

    console.log(`🔍 Filtering by keywords:`, keywordList);

    return articles.filter(article => {
      const title = (article.title || '').toLowerCase();
      const description = (article.description || '').toLowerCase();
      const content = (article.content || '').toLowerCase();
      
      // Combine all text fields for searching
      const searchText = `${title} ${description} ${content}`;

      // Check if any keyword matches
      return keywordList.some(keyword => searchText.includes(keyword));
    });
  }

  /**
   * Filter articles by keywords (legacy string format for backward compatibility)
   * @param {Array} articles - Array of articles
   * @param {string} keywords - Comma-separated keywords
   * @returns {Array} Filtered articles
   */
  filterByKeywords(articles, keywords) {
    if (!keywords || !keywords.trim()) {
      return articles;
    }

    // Split and clean keywords
    const keywordList = keywords
      .toLowerCase()
      .split(',')
      .map(k => k.trim())
      .filter(k => k.length > 0);

    // Use the new array-based method
    return this.filterByKeywordsArray(articles, keywordList);
  }

  /**
   * Remove duplicate articles based on title similarity
   * @param {Array} articles - Array of articles
   * @returns {Array} Deduplicated articles
   */
  removeDuplicates(articles) {
    const seen = new Set();
    const unique = [];

    for (const article of articles) {
      // Create a normalized key from title (lowercase, remove special chars)
      const normalizedTitle = article.title
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .trim();

      // Skip if we've seen a very similar title
      if (!seen.has(normalizedTitle)) {
        seen.add(normalizedTitle);
        unique.push(article);
      }
    }

    return unique;
  }

  /**
   * Sort articles by publication date (newest first)
   * @param {Array} articles - Array of articles
   * @returns {Array} Sorted articles
   */
  sortByDate(articles) {
    return articles.sort((a, b) => {
      const dateA = new Date(a.pubDate);
      const dateB = new Date(b.pubDate);
      return dateB - dateA; // Newest first
    });
  }

  /**
   * Format articles for email template
   * @param {Array} articles - Array of articles
   * @returns {Array} Formatted articles
   */
  formatForEmail(articles) {
    return articles.map(article => {
      // Format publication date
      let formattedDate = 'Recently';
      try {
        const date = new Date(article.pubDate);
        formattedDate = format(date, 'MMM dd, yyyy');
      } catch {
        console.warn('Failed to format date:', article.pubDate);
      }

      return {
        title: article.title,
        link: article.link,
        description: article.description,
        category: this.formatCategoryName(article.category),
        image: article.imageUrl || null,
        source: article.source || 'Hindustan Times',
        pubDate: formattedDate,
        author: article.author || null
      };
    });
  }

  /**
   * Format category name for display
   * @param {string} category - Category key
   * @returns {string} Formatted category name
   */
  formatCategoryName(category) {
    const categoryMap = {
      business: 'Business',
      technology: 'Technology',
      sports: 'Sports',
      entertainment: 'Entertainment',
      lifestyle: 'Lifestyle',
      india: 'India',
      world: 'World',
      cricket: 'Cricket',
      education: 'Education',
      science: 'Science',
      health: 'Health',
      opinion: 'Opinion'
    };

    return categoryMap[category] || category.charAt(0).toUpperCase() + category.slice(1);
  }

  /**
   * Get a preview of articles for testing
   * @param {Array<string>} categories - Categories to fetch
   * @param {number} limit - Number of articles
   * @returns {Promise<Array>} Preview articles
   */
  async getPreview(categories, limit = 5) {
    const preferences = { categories };
    return this.fetchArticlesForUser(preferences, limit);
  }

  /**
   * Test the aggregator with sample preferences
   * @returns {Promise<Object>} Test results
   */
  async testAggregator() {
    console.log('🧪 Testing NewsAggregatorService...\n');

    const testPreferences = {
      categories: ['technology', 'business', 'sports'],
      keywords: 'india, market, cricket'
    };

    try {
      const startTime = Date.now();
      const articles = await this.fetchArticlesForUser(testPreferences, 10);
      const duration = Date.now() - startTime;

      return {
        success: true,
        articlesCount: articles.length,
        duration: `${duration}ms`,
        categories: testPreferences.categories,
        keywords: testPreferences.keywords,
        sampleArticles: articles.slice(0, 3).map(a => ({
          title: a.title,
          category: a.category,
          pubDate: a.pubDate
        }))
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = NewsAggregatorService;
