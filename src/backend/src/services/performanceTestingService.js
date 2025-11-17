/**
 * Performance Testing Service
 * 
 * Provides comprehensive performance testing and monitoring capabilities:
 * - Page load time measurement
 * - API response time tracking
 * - Resource timing analysis
 * - Web Vitals metrics (LCP, FID, CLS, TTFB)
 * - Performance budgets validation
 * - Historical performance data
 * - Lighthouse integration
 * 
 * SM-20 Checkpoint 1: Performance Testing Infrastructure
 */

class PerformanceTestingService {
  constructor() {
    this.metrics = {
      pageLoads: [],
      apiCalls: [],
      webVitals: [],
      lighthouseScores: []
    };

    // Performance budgets (thresholds)
    this.budgets = {
      pageLoadTime: 3000, // 3 seconds
      apiResponseTime: 200, // 200ms (p95)
      bundleSize: 307200, // 300KB
      lighthouseScore: 90,
      lcp: 2500, // Largest Contentful Paint
      fid: 100,  // First Input Delay
      cls: 0.1,  // Cumulative Layout Shift
      ttfb: 600  // Time to First Byte
    };

    // Maximum history size
    this.maxHistorySize = 1000;
  }

  /**
   * Record page load metrics
   * @param {Object} metrics - Page load metrics
   * @param {string} metrics.url - Page URL
   * @param {number} metrics.loadTime - Total load time in ms
   * @param {number} metrics.domContentLoaded - DOMContentLoaded time
   * @param {number} metrics.firstPaint - First Paint time
   * @param {number} metrics.firstContentfulPaint - First Contentful Paint time
   * @param {Object} metrics.resources - Resource timing data
   * @returns {Object} Result with budget validation
   */
  recordPageLoad(metrics) {
    if (!metrics || !metrics.url || typeof metrics.loadTime !== 'number') {
      throw new Error('Invalid page load metrics: url and loadTime are required');
    }

    const record = {
      timestamp: Date.now(),
      url: metrics.url,
      loadTime: metrics.loadTime,
      domContentLoaded: metrics.domContentLoaded || null,
      firstPaint: metrics.firstPaint || null,
      firstContentfulPaint: metrics.firstContentfulPaint || null,
      resources: metrics.resources || {},
      userAgent: metrics.userAgent || 'unknown',
      connection: metrics.connection || 'unknown'
    };

    // Add to history
    this.metrics.pageLoads.push(record);
    this._trimHistory('pageLoads');

    // Validate against budget
    const budgetStatus = this._validateBudget('pageLoadTime', metrics.loadTime);

    return {
      success: true,
      record,
      budgetStatus,
      message: budgetStatus.passed 
        ? 'Page load within budget' 
        : `Page load exceeded budget by ${budgetStatus.exceededBy}ms`
    };
  }

  /**
   * Record API call performance
   * @param {Object} metrics - API call metrics
   * @param {string} metrics.endpoint - API endpoint
   * @param {string} metrics.method - HTTP method
   * @param {number} metrics.responseTime - Response time in ms
   * @param {number} metrics.statusCode - HTTP status code
   * @param {number} metrics.payloadSize - Response payload size in bytes
   * @returns {Object} Result with budget validation
   */
  recordApiCall(metrics) {
    if (!metrics || !metrics.endpoint || typeof metrics.responseTime !== 'number') {
      throw new Error('Invalid API metrics: endpoint and responseTime are required');
    }

    const record = {
      timestamp: Date.now(),
      endpoint: metrics.endpoint,
      method: metrics.method || 'GET',
      responseTime: metrics.responseTime,
      statusCode: metrics.statusCode || 200,
      payloadSize: metrics.payloadSize || 0,
      cached: metrics.cached || false
    };

    // Add to history
    this.metrics.apiCalls.push(record);
    this._trimHistory('apiCalls');

    // Validate against budget
    const budgetStatus = this._validateBudget('apiResponseTime', metrics.responseTime);

    return {
      success: true,
      record,
      budgetStatus,
      message: budgetStatus.passed 
        ? 'API response within budget' 
        : `API response exceeded budget by ${budgetStatus.exceededBy}ms`
    };
  }

  /**
   * Record Web Vitals metrics
   * @param {Object} vitals - Web Vitals metrics
   * @param {string} vitals.url - Page URL
   * @param {number} vitals.lcp - Largest Contentful Paint
   * @param {number} vitals.fid - First Input Delay
   * @param {number} vitals.cls - Cumulative Layout Shift
   * @param {number} vitals.ttfb - Time to First Byte
   * @returns {Object} Result with all budget validations
   */
  recordWebVitals(vitals) {
    if (!vitals || !vitals.url) {
      throw new Error('Invalid Web Vitals: url is required');
    }

    const record = {
      timestamp: Date.now(),
      url: vitals.url,
      lcp: vitals.lcp || null,
      fid: vitals.fid || null,
      cls: vitals.cls || null,
      ttfb: vitals.ttfb || null
    };

    // Add to history
    this.metrics.webVitals.push(record);
    this._trimHistory('webVitals');

    // Validate all vitals against budgets
    const budgetValidation = {
      lcp: vitals.lcp ? this._validateBudget('lcp', vitals.lcp) : { passed: null },
      fid: vitals.fid ? this._validateBudget('fid', vitals.fid) : { passed: null },
      cls: vitals.cls ? this._validateBudget('cls', vitals.cls) : { passed: null },
      ttfb: vitals.ttfb ? this._validateBudget('ttfb', vitals.ttfb) : { passed: null }
    };

    const allPassed = Object.values(budgetValidation).every(v => v.passed !== false);

    return {
      success: true,
      record,
      budgetValidation,
      allPassed,
      message: allPassed 
        ? 'All Web Vitals within budget' 
        : 'Some Web Vitals exceeded budget'
    };
  }

  /**
   * Record Lighthouse score
   * @param {Object} score - Lighthouse score data
   * @param {string} score.url - Page URL
   * @param {number} score.performance - Performance score (0-100)
   * @param {number} score.accessibility - Accessibility score (0-100)
   * @param {number} score.bestPractices - Best Practices score (0-100)
   * @param {number} score.seo - SEO score (0-100)
   * @param {Object} score.metrics - Detailed metrics
   * @returns {Object} Result with budget validation
   */
  recordLighthouseScore(score) {
    if (!score || !score.url || typeof score.performance !== 'number') {
      throw new Error('Invalid Lighthouse score: url and performance score are required');
    }

    const record = {
      timestamp: Date.now(),
      url: score.url,
      performance: score.performance,
      accessibility: score.accessibility || null,
      bestPractices: score.bestPractices || null,
      seo: score.seo || null,
      metrics: score.metrics || {}
    };

    // Add to history
    this.metrics.lighthouseScores.push(record);
    this._trimHistory('lighthouseScores');

    // Validate performance score against budget
    const budgetStatus = this._validateBudget('lighthouseScore', score.performance);

    return {
      success: true,
      record,
      budgetStatus,
      message: budgetStatus.passed 
        ? 'Lighthouse score meets budget' 
        : `Lighthouse score below budget by ${budgetStatus.exceededBy} points`
    };
  }

  /**
   * Get performance metrics summary
   * @param {Object} options - Query options
   * @param {string} options.type - Metric type (pageLoads, apiCalls, webVitals, lighthouseScores)
   * @param {number} options.limit - Maximum number of records
   * @param {string} options.url - Filter by URL
   * @returns {Object} Metrics summary
   */
  getMetrics(options = {}) {
    const { type, limit, url } = options;

    if (type && !this.metrics[type]) {
      throw new Error(`Invalid metric type: ${type}`);
    }

    const metricsToAnalyze = type ? { [type]: this.metrics[type] } : this.metrics;
    const summary = {};

    for (const [metricType, records] of Object.entries(metricsToAnalyze)) {
      let filteredRecords = [...records];

      // Filter by URL if provided
      if (url) {
        filteredRecords = filteredRecords.filter(r => r.url === url);
      }

      // Apply limit
      if (limit && limit > 0) {
        filteredRecords = filteredRecords.slice(-limit);
      }

      // Calculate statistics
      summary[metricType] = {
        count: filteredRecords.length,
        records: filteredRecords,
        statistics: this._calculateStatistics(metricType, filteredRecords)
      };
    }

    return {
      success: true,
      summary,
      budgets: this.budgets,
      timestamp: Date.now()
    };
  }

  /**
   * Get performance report
   * @param {Object} options - Report options
   * @param {number} options.timeRange - Time range in ms (default: 1 hour)
   * @returns {Object} Performance report
   */
  getPerformanceReport(options = {}) {
    const timeRange = options.timeRange || 3600000; // 1 hour default
    const cutoffTime = Date.now() - timeRange;

    const report = {
      timeRange: timeRange,
      generatedAt: Date.now(),
      budgets: this.budgets,
      metrics: {}
    };

    // Analyze each metric type
    for (const [type, records] of Object.entries(this.metrics)) {
      const recentRecords = records.filter(r => r.timestamp >= cutoffTime);
      
      report.metrics[type] = {
        count: recentRecords.length,
        statistics: this._calculateStatistics(type, recentRecords),
        budgetCompliance: this._calculateBudgetCompliance(type, recentRecords)
      };
    }

    // Overall health score (0-100)
    report.healthScore = this._calculateHealthScore(report.metrics);

    return {
      success: true,
      report
    };
  }

  /**
   * Clear metrics history
   * @param {string} type - Metric type to clear (optional, clears all if not provided)
   */
  clearMetrics(type = null) {
    if (type) {
      if (!this.metrics[type]) {
        throw new Error(`Invalid metric type: ${type}`);
      }
      this.metrics[type] = [];
      return { success: true, message: `Cleared ${type} metrics` };
    }

    // Clear all metrics
    for (const key of Object.keys(this.metrics)) {
      this.metrics[key] = [];
    }

    return { success: true, message: 'Cleared all metrics' };
  }

  /**
   * Update performance budgets
   * @param {Object} newBudgets - New budget values
   * @returns {Object} Updated budgets
   */
  updateBudgets(newBudgets) {
    if (!newBudgets || typeof newBudgets !== 'object') {
      throw new Error('Invalid budgets: must be an object');
    }

    // Validate budget keys
    const validKeys = Object.keys(this.budgets);
    const invalidKeys = Object.keys(newBudgets).filter(k => !validKeys.includes(k));
    
    if (invalidKeys.length > 0) {
      throw new Error(`Invalid budget keys: ${invalidKeys.join(', ')}`);
    }

    // Update budgets
    Object.assign(this.budgets, newBudgets);

    return {
      success: true,
      budgets: this.budgets
    };
  }

  /**
   * Validate a value against a budget
   * @private
   */
  _validateBudget(budgetKey, value) {
    const budget = this.budgets[budgetKey];
    // For Lighthouse scores, higher is better; for all others, lower is better
    const isHigherBetter = budgetKey === 'lighthouseScore';
    const passed = isHigherBetter ? value >= budget : value <= budget;
    const exceededBy = passed ? 0 : Math.abs(value - budget);

    return {
      budget,
      value,
      passed,
      exceededBy,
      percentageOver: passed ? 0 : ((Math.abs(value - budget)) / budget * 100).toFixed(2)
    };
  }

  /**
   * Calculate statistics for a metric type
   * @private
   */
  _calculateStatistics(type, records) {
    if (records.length === 0) {
      return { count: 0 };
    }

    const stats = { count: records.length };

    // Type-specific statistics
    switch (type) {
      case 'pageLoads':
        stats.loadTime = this._getNumericStats(records, 'loadTime');
        stats.firstContentfulPaint = this._getNumericStats(records, 'firstContentfulPaint');
        break;

      case 'apiCalls':
        stats.responseTime = this._getNumericStats(records, 'responseTime');
        stats.cacheHitRate = this._calculateCacheHitRate(records);
        break;

      case 'webVitals':
        stats.lcp = this._getNumericStats(records, 'lcp');
        stats.fid = this._getNumericStats(records, 'fid');
        stats.cls = this._getNumericStats(records, 'cls');
        stats.ttfb = this._getNumericStats(records, 'ttfb');
        break;

      case 'lighthouseScores':
        stats.performance = this._getNumericStats(records, 'performance');
        stats.accessibility = this._getNumericStats(records, 'accessibility');
        break;
    }

    return stats;
  }

  /**
   * Get numeric statistics (min, max, avg, p50, p95)
   * @private
   */
  _getNumericStats(records, field) {
    const values = records
      .map(r => r[field])
      .filter(v => v != null && !isNaN(v))
      .sort((a, b) => a - b);

    if (values.length === 0) return null;

    const sum = values.reduce((a, b) => a + b, 0);
    const avg = sum / values.length;

    return {
      min: values[0],
      max: values[values.length - 1],
      avg: Math.round(avg * 100) / 100,
      p50: this._percentile(values, 0.5),
      p95: this._percentile(values, 0.95)
    };
  }

  /**
   * Calculate percentile
   * @private
   */
  _percentile(sortedValues, percentile) {
    const index = Math.ceil(sortedValues.length * percentile) - 1;
    return sortedValues[Math.max(0, index)];
  }

  /**
   * Calculate cache hit rate
   * @private
   */
  _calculateCacheHitRate(records) {
    const total = records.length;
    if (total === 0) return 0;

    const hits = records.filter(r => r.cached === true).length;
    return Math.round((hits / total) * 100 * 100) / 100;
  }

  /**
   * Calculate budget compliance percentage
   * @private
   */
  _calculateBudgetCompliance(type, records) {
    if (records.length === 0) return 100;

    let compliantCount = 0;
    let totalCount = 0;

    records.forEach(record => {
      switch (type) {
        case 'pageLoads':
          if (record.loadTime != null) {
            totalCount++;
            if (record.loadTime <= this.budgets.pageLoadTime) compliantCount++;
          }
          break;

        case 'apiCalls':
          if (record.responseTime != null) {
            totalCount++;
            if (record.responseTime <= this.budgets.apiResponseTime) compliantCount++;
          }
          break;

        case 'webVitals':
          ['lcp', 'fid', 'cls', 'ttfb'].forEach(metric => {
            if (record[metric] != null) {
              totalCount++;
              if (record[metric] <= this.budgets[metric]) compliantCount++;
            }
          });
          break;

        case 'lighthouseScores':
          if (record.performance != null) {
            totalCount++;
            if (record.performance >= this.budgets.lighthouseScore) compliantCount++;
          }
          break;
      }
    });

    return totalCount > 0 ? Math.round((compliantCount / totalCount) * 100 * 100) / 100 : 100;
  }

  /**
   * Calculate overall health score
   * @private
   */
  _calculateHealthScore(metrics) {
    const scores = [];

    // Weight different metrics
    const weights = {
      pageLoads: 0.35,
      apiCalls: 0.25,
      webVitals: 0.30,
      lighthouseScores: 0.10
    };

    for (const [type, data] of Object.entries(metrics)) {
      if (data.budgetCompliance != null) {
        scores.push(data.budgetCompliance * (weights[type] || 0));
      }
    }

    const totalScore = scores.reduce((a, b) => a + b, 0);
    return Math.round(totalScore * 100) / 100;
  }

  /**
   * Trim history to maximum size
   * @private
   */
  _trimHistory(type) {
    if (this.metrics[type].length > this.maxHistorySize) {
      this.metrics[type] = this.metrics[type].slice(-this.maxHistorySize);
    }
  }
}

module.exports = new PerformanceTestingService();
