const { parseISO, isWithinInterval, subDays, startOfDay, endOfDay } = require('date-fns');

/**
 * ArticleFilterService - Advanced article filtering and personalization
 * 
 * Provides comprehensive filtering capabilities for articles based on:
 * - User preferences (categories, keywords)
 * - Date ranges and recency
 * - Source/publisher filters
 * - Priority scoring
 * - Content quality metrics
 */
class ArticleFilterService {
  constructor() {
    this.filterStats = {
      totalProcessed: 0,
      totalFiltered: 0,
      keywordMatches: 0,
      dateFilters: 0,
      sourceFilters: 0
    };
  }

  /**
   * Apply all filters to articles based on user preferences
   * @param {Array} articles - Array of article objects
   * @param {Object} filters - Filter configuration
   * @param {Array<string>} filters.keywords - Keywords to match
   * @param {Object} filters.dateRange - Date range filter
   * @param {Array<string>} filters.sources - Allowed sources
   * @param {Array<string>} filters.excludeSources - Excluded sources
   * @param {number} filters.minQualityScore - Minimum quality score
   * @returns {Array} Filtered articles
   */
  applyFilters(articles, filters = {}) {
    if (!Array.isArray(articles) || articles.length === 0) {
      return [];
    }

    this.filterStats.totalProcessed += articles.length;
    let filtered = [...articles];

    // Apply keyword filter
    if (filters.keywords && filters.keywords.length > 0) {
      filtered = this.filterByKeywords(filtered, filters.keywords);
      this.filterStats.keywordMatches += filtered.length;
    }

    // Apply date range filter
    if (filters.dateRange) {
      filtered = this.filterByDateRange(filtered, filters.dateRange);
      this.filterStats.dateFilters += filtered.length;
    }

    // Apply source filter (include specific sources)
    if (filters.sources) {
      // Handle both array format and object format { include, exclude }
      if (Array.isArray(filters.sources) && filters.sources.length > 0) {
        filtered = this.filterBySources(filtered, filters.sources, false);
        this.filterStats.sourceFilters += filtered.length;
      } else if (filters.sources.include && filters.sources.include.length > 0) {
        filtered = this.filterBySources(filtered, filters.sources.include, false);
        this.filterStats.sourceFilters += filtered.length;
      }
      
      // Handle exclude in object format
      if (filters.sources.exclude && filters.sources.exclude.length > 0) {
        filtered = this.filterBySources(filtered, filters.sources.exclude, true);
      }
    }

    // Apply source exclusion filter (legacy format)
    if (filters.excludeSources && filters.excludeSources.length > 0) {
      filtered = this.filterBySources(filtered, filters.excludeSources, true);
    }

    // Apply quality score filter
    if (filters.minQualityScore) {
      filtered = this.filterByQualityScore(filtered, filters.minQualityScore);
    }

    // Apply recency filter (prefer recent articles)
    if (filters.preferRecent) {
      filtered = this.sortByRecency(filtered);
    }

    // Apply limit
    if (filters.limit && typeof filters.limit === 'number' && filters.limit > 0) {
      filtered = filtered.slice(0, filters.limit);
    }

    this.filterStats.totalFiltered += filtered.length;
    return filtered;
  }

  /**
   * Filter articles by keywords (case-insensitive, searches title, description, content)
   * @param {Array} articles - Array of articles
   * @param {Array<string>} keywords - Keywords to search for
   * @param {Object} options - Filtering options
   * @param {string} options.matchMode - 'any' (OR) or 'all' (AND)
   * @returns {Array} Filtered articles with matched keywords
   */
  filterByKeywords(articles, keywords, options = { matchMode: 'any' }) {
    if (!keywords || !Array.isArray(keywords) || keywords.length === 0) {
      return articles;
    }

    const normalizedKeywords = keywords.map(k => k.toLowerCase().trim()).filter(k => k.length > 0);

    if (normalizedKeywords.length === 0) {
      return articles;
    }

    return articles.filter(article => {
      const title = (article.title || '').toLowerCase();
      const description = (article.description || '').toLowerCase();
      const content = (article.content || article.contentSnippet || '').toLowerCase();
      const searchText = `${title} ${description} ${content}`;

      // Track which keywords matched for scoring
      const matchedKeywords = normalizedKeywords.filter(keyword => 
        searchText.includes(keyword)
      );

      // Store matched keywords on article for reference
      article.matchedKeywords = matchedKeywords;
      article.keywordMatchCount = matchedKeywords.length;

      // Match mode: 'any' (OR) or 'all' (AND)
      if (options.matchMode === 'all') {
        return matchedKeywords.length === normalizedKeywords.length;
      } else {
        return matchedKeywords.length > 0;
      }
    });
  }

  /**
   * Filter articles by date range
   * @param {Array} articles - Array of articles
   * @param {Object} dateRange - Date range configuration
   * @param {Date|string} dateRange.start - Start date
   * @param {Date|string} dateRange.end - End date
   * @param {number} dateRange.days - Number of days back (alternative to start/end)
   * @returns {Array} Filtered articles
   */
  filterByDateRange(articles, dateRange) {
    if (!dateRange) {
      return articles;
    }

    const now = new Date();
    let startDate, endDate;

    // Handle different date range formats
    if (dateRange.days) {
      startDate = startOfDay(subDays(now, dateRange.days));
      endDate = endOfDay(now);
    } else if (dateRange.start && dateRange.end) {
      startDate = typeof dateRange.start === 'string' ? parseISO(dateRange.start) : dateRange.start;
      endDate = typeof dateRange.end === 'string' ? parseISO(dateRange.end) : dateRange.end;
    } else {
      return articles;
    }

    return articles.filter(article => {
      if (!article.pubDate) {
        return false;
      }

      try {
        const articleDate = new Date(article.pubDate);
        return isWithinInterval(articleDate, { start: startDate, end: endDate });
      } catch {
        console.warn(`Invalid date format for article: ${article.title}`);
        return false;
      }
    });
  }

  /**
   * Filter articles by source/publisher
   * @param {Array} articles - Array of articles
   * @param {Array<string>} sources - Source names to filter
   * @param {boolean} exclude - If true, exclude these sources; if false, include only these
   * @returns {Array} Filtered articles
   */
  filterBySources(articles, sources, exclude = false) {
    if (!sources || !Array.isArray(sources) || sources.length === 0) {
      return articles;
    }

    const normalizedSources = sources.map(s => s.toLowerCase().trim());

    return articles.filter(article => {
      const articleSource = (article.source || '').toLowerCase();
      const matchesSource = normalizedSources.some(source => 
        articleSource.includes(source) || source.includes(articleSource)
      );

      return exclude ? !matchesSource : matchesSource;
    });
  }

  /**
   * Calculate quality score for an article based on multiple factors
   * @param {Object} article - Article object
   * @returns {number} Quality score (0-100)
   */
  calculateQualityScore(article) {
    let score = 50; // Base score

    // Has image (+10)
    if (article.imageUrl || article.image) {
      score += 10;
    }

    // Has content/description (+10)
    if (article.content && article.content.length > 200) {
      score += 10;
    } else if (article.description && article.description.length > 100) {
      score += 5;
    }

    // Has author (+5)
    if (article.author) {
      score += 5;
    }

    // Recency bonus (up to +15)
    if (article.pubDate) {
      const hoursAgo = (Date.now() - new Date(article.pubDate).getTime()) / (1000 * 60 * 60);
      if (hoursAgo < 6) score += 15;
      else if (hoursAgo < 24) score += 10;
      else if (hoursAgo < 72) score += 5;
    }

    // Keyword match bonus (up to +10)
    if (article.keywordMatchCount) {
      score += Math.min(article.keywordMatchCount * 3, 10);
    }

    return Math.min(score, 100);
  }

  /**
   * Filter articles by minimum quality score
   * @param {Array} articles - Array of articles
   * @param {number} minScore - Minimum quality score (0-100)
   * @returns {Array} Filtered articles with quality scores
   */
  filterByQualityScore(articles, minScore) {
    return articles
      .map(article => ({
        ...article,
        qualityScore: this.calculateQualityScore(article)
      }))
      .filter(article => article.qualityScore >= minScore);
  }

  /**
   * Sort articles by recency (newest first) with quality score tiebreaker
   * @param {Array} articles - Array of articles
   * @returns {Array} Sorted articles
   */
  sortByRecency(articles) {
    return articles.sort((a, b) => {
      const dateA = new Date(a.pubDate || 0);
      const dateB = new Date(b.pubDate || 0);
      
      // Primary sort: by date (newest first)
      const dateDiff = dateB - dateA;
      if (dateDiff !== 0) return dateDiff;

      // Tiebreaker: by quality score
      const scoreA = a.qualityScore || this.calculateQualityScore(a);
      const scoreB = b.qualityScore || this.calculateQualityScore(b);
      return scoreB - scoreA;
    });
  }

  /**
   * Sort articles by relevance (keyword matches + quality score)
   * @param {Array} articles - Array of articles
   * @returns {Array} Sorted articles
   */
  sortByRelevance(articles) {
    return articles.sort((a, b) => {
      const scoreA = (a.keywordMatchCount || 0) * 10 + (a.qualityScore || 0);
      const scoreB = (b.keywordMatchCount || 0) * 10 + (b.qualityScore || 0);
      return scoreB - scoreA;
    });
  }

  /**
   * Filter articles to only recent ones (last N days)
   * @param {Array} articles - Array of articles
   * @param {number} days - Number of days (default: 7)
   * @returns {Array} Filtered articles
   */
  filterRecent(articles, days = 7) {
    return this.filterByDateRange(articles, { days });
  }

  /**
   * Remove duplicate articles based on similarity
   * @param {Array} articles - Array of articles
   * @param {Object} options - Deduplication options
   * @param {number} options.titleSimilarityThreshold - Similarity threshold (0-1)
   * @returns {Array} Deduplicated articles
   */
  removeDuplicates(articles, options = { titleSimilarityThreshold: 0.9 }) {
    const seen = new Map();
    const unique = [];

    for (const article of articles) {
      const normalizedTitle = this.normalizeTitle(article.title);
      
      // Check for exact match
      if (seen.has(normalizedTitle)) {
        // Compare quality scores and keep the better one
        const currentScore = this.calculateQualityScore(article);
        const existingArticle = seen.get(normalizedTitle);
        const existingScore = this.calculateQualityScore(existingArticle);
        
        if (currentScore > existingScore) {
          // Replace with better article
          const index = unique.indexOf(existingArticle);
          if (index > -1) {
            unique[index] = article;
            seen.set(normalizedTitle, article);
          }
        }
        continue;
      }

      // Check for similar titles (fuzzy matching)
      let isDuplicate = false;
      for (const [seenTitle, seenArticle] of seen.entries()) {
        if (this.calculateTitleSimilarity(normalizedTitle, seenTitle) >= options.titleSimilarityThreshold) {
          isDuplicate = true;
          // Keep the one with higher quality score
          const currentScore = this.calculateQualityScore(article);
          const seenScore = this.calculateQualityScore(seenArticle);
          if (currentScore > seenScore) {
            // Replace with better article
            const index = unique.indexOf(seenArticle);
            if (index > -1) {
              unique[index] = article;
              seen.delete(seenTitle);
              seen.set(normalizedTitle, article);
            }
          }
          break;
        }
      }

      if (!isDuplicate) {
        seen.set(normalizedTitle, article);
        unique.push(article);
      }
    }

    return unique;
  }

  /**
   * Normalize title for comparison
   * @param {string} title - Article title
   * @returns {string} Normalized title
   */
  normalizeTitle(title) {
    return (title || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Calculate similarity between two titles (Jaccard similarity)
   * @param {string} title1 - First title
   * @param {string} title2 - Second title
   * @returns {number} Similarity score (0-1)
   */
  calculateTitleSimilarity(title1, title2) {
    const words1 = new Set(title1.split(' '));
    const words2 = new Set(title2.split(' '));
    
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);
    
    return union.size === 0 ? 0 : intersection.size / union.size;
  }

  /**
   * Get filtering statistics
   * @returns {Object} Statistics object
   */
  getStats() {
    return {
      ...this.filterStats,
      filterRate: this.filterStats.totalProcessed > 0 
        ? (this.filterStats.totalFiltered / this.filterStats.totalProcessed * 100).toFixed(2) + '%'
        : '0%'
    };
  }

  /**
   * Reset filtering statistics
   */
  resetStats() {
    this.filterStats = {
      totalProcessed: 0,
      totalFiltered: 0,
      keywordMatches: 0,
      dateFilters: 0,
      sourceFilters: 0
    };
  }
}

module.exports = ArticleFilterService;
