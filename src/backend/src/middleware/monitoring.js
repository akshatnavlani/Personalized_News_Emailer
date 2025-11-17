/**
 * Monitoring Middleware
 * Tracks request metrics for performance monitoring
 */

const monitoringService = require('../services/monitoringService');

/**
 * Request monitoring middleware
 * Records response times and success/failure rates
 */
const requestMonitoring = (req, res, next) => {
  const startTime = Date.now();

  // Capture response finish event
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    const success = res.statusCode < 400;

    // Record the request in monitoring service
    monitoringService.recordRequest(responseTime, success);

    // Log slow requests (>1000ms)
    if (responseTime > 1000) {
      console.warn(`⚠️  Slow request detected: ${req.method} ${req.path} - ${responseTime}ms`);
    }
  });

  next();
};

/**
 * Error monitoring middleware
 * Captures and logs errors for monitoring
 */
const errorMonitoring = (err, req, res, next) => {
  // Record failed request
  monitoringService.recordRequest(0, false);

  // Log error details
  console.error('❌ Error captured by monitoring:', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  // Pass to next error handler
  next(err);
};

module.exports = {
  requestMonitoring,
  errorMonitoring
};
