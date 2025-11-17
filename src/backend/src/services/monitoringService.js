/**
 * MonitoringService - System Health & Performance Monitoring
 * 
 * Tracks system metrics for 99.5% availability target:
 * - Uptime tracking
 * - Response time monitoring
 * - Error rate tracking
 * - Service health checks
 */

class MonitoringService {
  constructor() {
    this.startTime = Date.now();
    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      totalResponseTime: 0,
      slowRequests: 0, // Requests > 1000ms
      downtimeIncidents: [],
      healthChecks: {
        database: { status: 'unknown', lastCheck: null },
        email: { status: 'unknown', lastCheck: null },
        rss: { status: 'unknown', lastCheck: null },
        cache: { status: 'unknown', lastCheck: null }
      }
    };

    // Periodic health checks every 5 minutes
    this.healthCheckInterval = null;
    this.isMonitoring = false;
  }

  /**
   * Start monitoring service
   */
  start() {
    if (this.isMonitoring) {
      console.log('⚠️  Monitoring service already running');
      return;
    }

    this.isMonitoring = true;
    this.startTime = Date.now();
    console.log('📊 Monitoring service started');

    // Start periodic health checks (every 5 minutes)
    this.healthCheckInterval = setInterval(() => {
      this.performHealthChecks().catch(err => {
        console.error('Health check failed:', err);
      });
    }, 5 * 60 * 1000); // 5 minutes
  }

  /**
   * Stop monitoring service
   */
  stop() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
    this.isMonitoring = false;
    console.log('🛑 Monitoring service stopped');
  }

  /**
   * Record a request and its response time
   * @param {number} responseTime - Response time in milliseconds
   * @param {boolean} success - Whether the request was successful
   */
  recordRequest(responseTime, success = true) {
    this.metrics.totalRequests++;
    this.metrics.totalResponseTime += responseTime;

    if (success) {
      this.metrics.successfulRequests++;
    } else {
      this.metrics.failedRequests++;
    }

    // Track slow requests (>1000ms)
    if (responseTime > 1000) {
      this.metrics.slowRequests++;
    }
  }

  /**
   * Record a downtime incident
   * @param {Object} incident - Incident details
   * @param {Date} incident.startTime - When downtime started
   * @param {Date} incident.endTime - When service recovered (optional)
   * @param {string} incident.reason - Reason for downtime
   */
  recordDowntime(incident) {
    this.metrics.downtimeIncidents.push({
      startTime: incident.startTime || new Date(),
      endTime: incident.endTime || null,
      reason: incident.reason || 'Unknown',
      duration: incident.endTime 
        ? incident.endTime - incident.startTime 
        : null
    });
  }

  /**
   * Get current system metrics
   * @returns {Object} System metrics
   */
  getMetrics() {
    const uptime = this.getUptime();
    const avgResponseTime = this.metrics.totalRequests > 0
      ? Math.round(this.metrics.totalResponseTime / this.metrics.totalRequests)
      : 0;

    const errorRate = this.metrics.totalRequests > 0
      ? ((this.metrics.failedRequests / this.metrics.totalRequests) * 100).toFixed(2)
      : 0;

    const successRate = this.metrics.totalRequests > 0
      ? ((this.metrics.successfulRequests / this.metrics.totalRequests) * 100).toFixed(2)
      : 100;

    return {
      uptime: {
        milliseconds: uptime,
        seconds: Math.floor(uptime / 1000),
        minutes: Math.floor(uptime / 60000),
        hours: Math.floor(uptime / 3600000),
        days: Math.floor(uptime / 86400000),
        formatted: this.formatUptime(uptime)
      },
      requests: {
        total: this.metrics.totalRequests,
        successful: this.metrics.successfulRequests,
        failed: this.metrics.failedRequests,
        slow: this.metrics.slowRequests,
        successRate: parseFloat(successRate),
        errorRate: parseFloat(errorRate)
      },
      performance: {
        averageResponseTime: avgResponseTime,
        totalResponseTime: this.metrics.totalResponseTime,
        slowRequestThreshold: 1000
      },
      downtime: {
        incidents: this.metrics.downtimeIncidents.length,
        totalDowntime: this.calculateTotalDowntime(),
        recentIncidents: this.metrics.downtimeIncidents.slice(-5)
      },
      healthChecks: this.metrics.healthChecks,
      monitoring: {
        isActive: this.isMonitoring,
        startTime: new Date(this.startTime).toISOString()
      }
    };
  }

  /**
   * Get system uptime in milliseconds
   * @returns {number} Uptime in milliseconds
   */
  getUptime() {
    return Date.now() - this.startTime;
  }

  /**
   * Format uptime for human readability
   * @param {number} uptime - Uptime in milliseconds
   * @returns {string} Formatted uptime string
   */
  formatUptime(uptime) {
    const days = Math.floor(uptime / 86400000);
    const hours = Math.floor((uptime % 86400000) / 3600000);
    const minutes = Math.floor((uptime % 3600000) / 60000);
    const seconds = Math.floor((uptime % 60000) / 1000);

    const parts = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);
    if (seconds > 0 || parts.length === 0) parts.push(`${seconds}s`);

    return parts.join(' ');
  }

  /**
   * Calculate total downtime from incidents
   * @returns {number} Total downtime in milliseconds
   */
  calculateTotalDowntime() {
    return this.metrics.downtimeIncidents.reduce((total, incident) => {
      if (incident.duration) {
        return total + incident.duration;
      }
      // If ongoing, calculate from start to now
      if (!incident.endTime) {
        return total + (Date.now() - new Date(incident.startTime).getTime());
      }
      return total;
    }, 0);
  }

  /**
   * Perform health checks on all services
   * @returns {Promise<Object>} Health check results
   */
  async performHealthChecks() {
    const results = {};

    // Database health check (Firestore)
    results.database = await this.checkDatabaseHealth();

    // Email service health check
    results.email = await this.checkEmailHealth();

    // RSS service health check
    results.rss = await this.checkRSSHealth();

    // Cache health check
    results.cache = await this.checkCacheHealth();

    // Update metrics
    this.metrics.healthChecks = results;

    return results;
  }

  /**
   * Check database (Firestore) health
   * @returns {Promise<Object>} Health status
   */
  async checkDatabaseHealth() {
    const startTime = Date.now();
    
    try {
      // Try to access Firestore (this will fail gracefully if not configured)
      const { getFirestore } = require('firebase-admin/firestore');
      const db = getFirestore();
      
      // Simple read operation to test connectivity
      await db.collection('health_check').limit(1).get();
      
      const responseTime = Date.now() - startTime;
      
      return {
        status: 'healthy',
        responseTime,
        lastCheck: new Date().toISOString(),
        message: 'Database connection successful'
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      return {
        status: 'degraded',
        responseTime,
        lastCheck: new Date().toISOString(),
        message: error.message || 'Database check failed',
        error: error.message
      };
    }
  }

  /**
   * Check email service health
   * @returns {Promise<Object>} Health status
   */
  async checkEmailHealth() {
    const startTime = Date.now();
    
    try {
      require('./emailService');
      
      // Check if email service is configured
      const hasConfig = process.env.EMAIL_USER && process.env.EMAIL_PASSWORD;
      
      if (!hasConfig) {
        return {
          status: 'degraded',
          responseTime: Date.now() - startTime,
          lastCheck: new Date().toISOString(),
          message: 'Email service not configured'
        };
      }

      // Email service exists and is configured
      return {
        status: 'healthy',
        responseTime: Date.now() - startTime,
        lastCheck: new Date().toISOString(),
        message: 'Email service configured'
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        lastCheck: new Date().toISOString(),
        message: 'Email service check failed',
        error: error.message
      };
    }
  }

  /**
   * Check RSS service health
   * @returns {Promise<Object>} Health status
   */
  async checkRSSHealth() {
    const startTime = Date.now();
    
    try {
      require('./rssService');
      
      // RSS service is always available (no external dependencies)
      return {
        status: 'healthy',
        responseTime: Date.now() - startTime,
        lastCheck: new Date().toISOString(),
        message: 'RSS service operational'
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        lastCheck: new Date().toISOString(),
        message: 'RSS service check failed',
        error: error.message
      };
    }
  }

  /**
   * Check cache health
   * @returns {Promise<Object>} Health status
   */
  async checkCacheHealth() {
    const startTime = Date.now();
    
    try {
      const ArticleCache = require('./articleCache');
      const cache = new ArticleCache();
      
      // Test cache operations
      cache.set('health_check', { test: true });
      const result = cache.get('health_check');
      cache.delete('health_check');
      
      if (result && result.test) {
        return {
          status: 'healthy',
          responseTime: Date.now() - startTime,
          lastCheck: new Date().toISOString(),
          message: 'Cache operational',
          stats: cache.getStats()
        };
      }
      
      throw new Error('Cache read/write test failed');
    } catch (error) {
      return {
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        lastCheck: new Date().toISOString(),
        message: 'Cache check failed',
        error: error.message
      };
    }
  }

  /**
   * Get system status summary
   * @returns {Object} System status
   */
  getSystemStatus() {
    const metrics = this.getMetrics();
    
    // Determine overall system health
    const healthStatuses = Object.values(this.metrics.healthChecks).map(h => h.status);
    const hasUnhealthy = healthStatuses.includes('unhealthy');
    const hasDegraded = healthStatuses.includes('degraded');
    
    let overallStatus = 'healthy';
    if (hasUnhealthy) {
      overallStatus = 'unhealthy';
    } else if (hasDegraded) {
      overallStatus = 'degraded';
    }

    return {
      status: overallStatus,
      uptime: metrics.uptime.formatted,
      timestamp: new Date().toISOString(),
      services: {
        database: this.metrics.healthChecks.database.status,
        email: this.metrics.healthChecks.email.status,
        rss: this.metrics.healthChecks.rss.status,
        cache: this.metrics.healthChecks.cache.status
      },
      metrics: {
        requestsPerMinute: this.calculateRequestsPerMinute(),
        averageResponseTime: metrics.performance.averageResponseTime,
        errorRate: metrics.requests.errorRate,
        successRate: metrics.requests.successRate
      }
    };
  }

  /**
   * Calculate requests per minute
   * @returns {number} Requests per minute
   */
  calculateRequestsPerMinute() {
    const uptimeMinutes = Math.max(1, Math.floor(this.getUptime() / 60000));
    return Math.round(this.metrics.totalRequests / uptimeMinutes);
  }

  /**
   * Reset all metrics (useful for testing)
   */
  reset() {
    this.startTime = Date.now();
    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      totalResponseTime: 0,
      slowRequests: 0,
      downtimeIncidents: [],
      healthChecks: {
        database: { status: 'unknown', lastCheck: null },
        email: { status: 'unknown', lastCheck: null },
        rss: { status: 'unknown', lastCheck: null },
        cache: { status: 'unknown', lastCheck: null }
      }
    };
  }
}

// Export singleton instance
const monitoringService = new MonitoringService();
module.exports = monitoringService;
