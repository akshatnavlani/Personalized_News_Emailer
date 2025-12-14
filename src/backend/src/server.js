const express = require('express');
const cors = require('cors');
const path = require('path');
const https = require('https');
const fs = require('fs');

// Load environment variables from the parent directory
const envPath = path.join(__dirname, '..', '.env');
console.log('Loading .env from:', envPath);
const result = require('dotenv').config({ path: envPath });
if (result.error) {
  console.warn(`⚠️  No .env file at ${envPath}; using defaults and process environment`);
} else {
  console.log('✅ Loaded', Object.keys(result.parsed || {}).length, 'environment variables');
}

// Validate environment variables
const { validateOrThrow } = require('./config/envValidator');
if (process.env.NODE_ENV !== 'test') {
  try {
    validateOrThrow();
  } catch (error) {
    console.error('❌ Environment validation failed:', error.message);
    process.exit(1);
  }
}

// Initialize Firebase Admin SDK
const { initializeFirebase, isFirebaseConfigured } = require('./config/firebase');
if (process.env.NODE_ENV !== 'test') {
  initializeFirebase();
}

const app = express();

// Behind a hosting proxy (Railway, Render, ...) req.ip is the proxy's address
// unless Express trusts X-Forwarded-For; rate limiting is keyed on req.ip.
if (process.env.TRUST_PROXY) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);
}
const PORT = process.env.PORT || 3000;
const HTTPS_PORT = process.env.HTTPS_PORT || 3443;
const USE_HTTPS = process.env.USE_HTTPS === 'true';

// Import middleware
const { apiLimiter, emailLimiter, rssLimiter } = require('./middleware/rateLimiter');
const { getHelmetMiddleware, additionalSecurityHeaders, securityLogger } = require('./middleware/security');
const { validateContentType, validateRequestSize } = require('./middleware/validation');
const { requestMonitoring, errorMonitoring } = require('./middleware/monitoring');
const { sanitizeRequest, validateXSS } = require('./middleware/xssSanitization');
const { addNonce, createCSPMiddleware } = require('./middleware/enhancedCSP');
const { createCompressionMiddleware } = require('./middleware/compressionMiddleware');
const { createPerformanceTrackingMiddleware } = require('./middleware/performanceTrackingMiddleware');
const { createCachingMiddleware } = require('./middleware/apiCachingMiddleware');

// Import services
const monitoringService = require('./services/monitoringService');

// Import routes
const newsRoutes = require('./routes/newsRoutes');
const userRoutes = require('./routes/userRoutes');
const emailRoutes = require('./routes/emailRoutes');
const aggregatorRoutes = require('./routes/aggregatorRoutes');
const schedulerRoutes = require('./routes/schedulerRoutes');
const adminRoutes = require('./routes/adminRoutes');
const monitoringRoutes = require('./routes/monitoringRoutes');
const securityRoutes = require('./routes/securityRoutes');
const performanceRoutes = require('./routes/performanceRoutes');

// CORS Configuration
const allowedOrigins = process.env.ALLOWED_ORIGINS 
  ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim())
  : ['http://localhost:5173', 'https://localhost:5173'];

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.warn(`⚠️  CORS blocked request from origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

// Security Middleware (SM-19 Enhanced XSS Protection)
app.use(addNonce()); // Add CSP nonce to requests
app.use(createCSPMiddleware()); // Enhanced Content Security Policy with nonces
app.use(getHelmetMiddleware()); // Helmet security headers
app.use(additionalSecurityHeaders); // Custom security headers
app.use(securityLogger); // Security event logging

// Middleware
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' })); // Limit JSON payload size
app.use(express.urlencoded({ extended: true, limit: '1mb' })); // Parse URL-encoded bodies
app.use(validateContentType); // Validate Content-Type
app.use(validateRequestSize(1048576)); // 1MB request size limit

// XSS Protection Middleware (SM-19)
app.use(sanitizeRequest()); // Sanitize all incoming requests
app.use(validateXSS()); // Validate and log XSS threats

// Performance Optimization Middleware (SM-20 Checkpoint 2)
app.use(createCompressionMiddleware()); // Response compression (gzip/deflate)
app.use(createCachingMiddleware()); // API response caching with ETag support
app.use(createPerformanceTrackingMiddleware({ enabled: process.env.NODE_ENV !== 'test' })); // Auto-track API performance

// Start monitoring service
if (process.env.NODE_ENV !== 'test') {
  monitoringService.start();
}

// Request monitoring middleware
app.use(requestMonitoring);

// Apply rate limiting to all API routes
app.use('/api/', apiLimiter);

// Routes with specific rate limiters
app.use('/api/news', newsRoutes);
app.use('/api/user', userRoutes);
app.use('/api/email', emailLimiter, emailRoutes); // Email rate limiter
app.use('/api/aggregator', rssLimiter, aggregatorRoutes); // RSS rate limiter
app.use('/api/scheduler', schedulerRoutes);
app.use('/api/filter', require('./routes/filterRoutes')); // Article filtering routes with RBAC
app.use('/api/admin', adminRoutes); // Admin routes with auth middleware
app.use('/api/monitoring', monitoringRoutes); // Monitoring and health check routes
app.use('/api/security', securityRoutes); // Security scanning and vulnerability detection routes
app.use('/api/performance', performanceRoutes); // Performance testing and monitoring routes (SM-20)

// Authentication routes (if they exist) - apply strict rate limiter
// app.use('/api/auth', authLimiter, authRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'ok', 
    timestamp: Date.now(),
    service: 'Personalized News Emailer API'
  });
});

// Example API routes (expand as needed)
app.get('/api/news', (req, res) => {
  res.status(200).json({ 
    message: 'News endpoint - to be implemented',
    data: []
  });
});

// Test route for error handling (only for non-production environments)
// This route is used to test the error middleware functionality
if (process.env.NODE_ENV !== 'production') {
  app.get('/api/test-error', (req, res, next) => {
    const error = new Error('Test error for middleware');
    next(error);
  });
}

// 404 handler (must come before error handler)
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handling middleware (must have 4 parameters)
app.use(errorMonitoring); // Monitor errors
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Export for testing (Rubric 3.1 - Integration tests)
/* istanbul ignore next */
if (require.main === module) {
  // Function to start HTTP server
  const startHttpServer = () => {
    const server = app.listen(PORT, () => {
      console.log(`✅ HTTP Server running on port ${PORT}`);
      console.log(`   Access at: http://localhost:${PORT}`);
      if (!isFirebaseConfigured()) console.log('ℹ️  RSS-only mode: no Firestore configured');
      
      // Auto-start email scheduler
      const emailScheduler = require('./services/emailScheduler');
      emailScheduler.start();
      console.log('✅ Email scheduler started automatically');
    });
    return server;
  };

  // Function to start HTTPS server
  const startHttpsServer = () => {
    const projectRoot = path.join(__dirname, '../..');
    const certPath = path.join(projectRoot, 'certs');
    const keyFile = path.join(certPath, 'localhost-key.pem');
    const certFile = path.join(certPath, 'localhost-cert.pem');

    // Check if certificates exist
    if (fs.existsSync(keyFile) && fs.existsSync(certFile)) {
      const httpsOptions = {
        key: fs.readFileSync(keyFile),
        cert: fs.readFileSync(certFile)
      };

      const server = https.createServer(httpsOptions, app).listen(HTTPS_PORT, () => {
        console.log(`✅ HTTPS Server running on port ${HTTPS_PORT}`);
        console.log(`   Access at: https://localhost:${HTTPS_PORT}`);
        console.log(`🔐 TLS/SSL encryption enabled`);
        if (!isFirebaseConfigured()) console.log('ℹ️  RSS-only mode: no Firestore configured');
        
        // Auto-start email scheduler
        const emailScheduler = require('./services/emailScheduler');
        emailScheduler.start();
        console.log('✅ Email scheduler started automatically');
      });
      return server;
    } else {
      console.warn('⚠️  HTTPS requested but certificates not found');
      console.warn('📝 Run: npm run generate-certs or bash scripts/generate-certs.sh');
      console.warn('🔄 Starting HTTP server instead');
      return startHttpServer();
    }
  };

  // Start appropriate server based on configuration
  const server = USE_HTTPS ? startHttpsServer() : startHttpServer();

  // Graceful shutdown handler
  const shutdown = () => {
    console.log('\nShutting down gracefully...');
    
    // Stop email scheduler
    const emailScheduler = require('./services/emailScheduler');
    emailScheduler.stop();

    // Close server
    server.close(() => {
      console.log('Server closed');
      process.exit(0);
    });

    // Force exit after 10 seconds
    setTimeout(() => {
      console.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  // Handle shutdown signals
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

module.exports = app;