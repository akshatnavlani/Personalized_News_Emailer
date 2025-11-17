/**
 * Unit Tests for Performance Tracking Middleware
 * 
 * Tests automatic API performance tracking:
 * - Response time measurement
 * - Integration with PerformanceTestingService
 * - Path exclusion
 * - Slow request filtering
 * - Cache tracking
 * 
 * SM-20 Checkpoint 2: Backend Performance Optimizations
 */

const { 
  createPerformanceTrackingMiddleware,
  getTrackingConfig 
} = require('../../../../src/backend/src/middleware/performanceTrackingMiddleware');

// Mock the performance testing service
jest.mock('../../../../src/backend/src/services/performanceTestingService', () => ({
  recordApiCall: jest.fn()
}));

const performanceTestingService = require('../../../../src/backend/src/services/performanceTestingService');

describe('Performance Tracking Middleware - Unit Tests', () => {
  let req, res, next;

  beforeEach(() => {
    jest.clearAllMocks();
    
    req = {
      method: 'GET',
      path: '/api/news',
      get: jest.fn()
    };
    
    res = {
      end: jest.fn(),
      getHeader: jest.fn(),
      statusCode: 200
    };
    
    next = jest.fn();
  });

  describe('createPerformanceTrackingMiddleware', () => {
    test('should create middleware function', () => {
      const middleware = createPerformanceTrackingMiddleware();
      expect(typeof middleware).toBe('function');
    });

    test('should call next() immediately', () => {
      const middleware = createPerformanceTrackingMiddleware({ enabled: true });
      middleware(req, res, next);
      
      expect(next).toHaveBeenCalled();
    });

    test('should not track when disabled', () => {
      const middleware = createPerformanceTrackingMiddleware({ enabled: false });
      middleware(req, res, next);
      
      // Trigger response end
      res.end();
      
      expect(performanceTestingService.recordApiCall).not.toHaveBeenCalled();
    });

    test('should skip excluded paths', () => {
      const middleware = createPerformanceTrackingMiddleware({
        enabled: true,
        excludePaths: ['/health', '/favicon.ico']
      });
      
      req.path = '/health';
      middleware(req, res, next);
      res.end();
      
      expect(performanceTestingService.recordApiCall).not.toHaveBeenCalled();
    });

    test('should track API calls on response end', (done) => {
      const middleware = createPerformanceTrackingMiddleware({ enabled: true });
      middleware(req, res, next);
      
      // Wait a bit to simulate processing
      setTimeout(() => {
        res.end();
        
        expect(performanceTestingService.recordApiCall).toHaveBeenCalled();
        expect(performanceTestingService.recordApiCall).toHaveBeenCalledWith(
          expect.objectContaining({
            endpoint: expect.stringContaining('/api/news'),
            method: 'GET',
            responseTime: expect.any(Number),
            statusCode: 200
          })
        );
        done();
      }, 10);
    });

    test('should track different HTTP methods', (done) => {
      const methods = ['GET', 'POST', 'PUT', 'DELETE'];
      
      jest.clearAllMocks();
      
      methods.forEach((method, index) => {
        const middleware = createPerformanceTrackingMiddleware({ enabled: true });
        const methodReq = { ...req, method };
        const methodRes = {
          end: jest.fn(),
          getHeader: jest.fn(),
          statusCode: 200
        };
        const methodNext = jest.fn();
        
        middleware(methodReq, methodRes, methodNext);
        methodRes.end();
      });
      
      // Wait for all calls to complete
      setTimeout(() => {
        expect(performanceTestingService.recordApiCall).toHaveBeenCalledTimes(methods.length);
        done();
      }, 50);
    });

    test('should detect cached responses', (done) => {
      const middleware = createPerformanceTrackingMiddleware({ enabled: true });
      middleware(req, res, next);
      
      res.getHeader.mockImplementation((header) => {
        if (header === 'X-Cache') return 'HIT';
        return null;
      });
      
      setTimeout(() => {
        res.end();
        
        expect(performanceTestingService.recordApiCall).toHaveBeenCalledWith(
          expect.objectContaining({
            cached: true
          })
        );
        done();
      }, 10);
    });

    test('should detect uncached responses', (done) => {
      const middleware = createPerformanceTrackingMiddleware({ enabled: true });
      middleware(req, res, next);
      
      res.getHeader.mockReturnValue(null);
      
      setTimeout(() => {
        res.end();
        
        expect(performanceTestingService.recordApiCall).toHaveBeenCalledWith(
          expect.objectContaining({
            cached: false
          })
        );
        done();
      }, 10);
    });
  });

  describe('Slow Request Tracking', () => {
    test('should track all requests when trackOnlySlowRequests is false', (done) => {
      const middleware = createPerformanceTrackingMiddleware({
        enabled: true,
        trackOnlySlowRequests: false
      });
      
      middleware(req, res, next);
      
      // Fast request
      setImmediate(() => {
        res.end();
        expect(performanceTestingService.recordApiCall).toHaveBeenCalled();
        done();
      });
    });

    test('should only track slow requests when enabled', (done) => {
      const middleware = createPerformanceTrackingMiddleware({
        enabled: true,
        trackOnlySlowRequests: true,
        slowRequestThreshold: 50
      });
      
      middleware(req, res, next);
      
      // Fast request (< 50ms)
      setTimeout(() => {
        res.end();
        expect(performanceTestingService.recordApiCall).not.toHaveBeenCalled();
        done();
      }, 10);
    });

    test('should track requests exceeding threshold', (done) => {
      const middleware = createPerformanceTrackingMiddleware({
        enabled: true,
        trackOnlySlowRequests: true,
        slowRequestThreshold: 20
      });
      
      middleware(req, res, next);
      
      // Slow request (> 20ms)
      setTimeout(() => {
        res.end();
        expect(performanceTestingService.recordApiCall).toHaveBeenCalled();
        done();
      }, 30);
    });
  });

  describe('Error Handling', () => {
    test('should not throw if recordApiCall fails', (done) => {
      performanceTestingService.recordApiCall.mockImplementation(() => {
        throw new Error('Service error');
      });
      
      const consoleWarn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      
      const middleware = createPerformanceTrackingMiddleware({ enabled: true });
      middleware(req, res, next);
      
      setTimeout(() => {
        expect(() => res.end()).not.toThrow();
        expect(consoleWarn).toHaveBeenCalled();
        consoleWarn.mockRestore();
        done();
      }, 10);
    });

    test('should log warning on tracking error', (done) => {
      performanceTestingService.recordApiCall.mockImplementation(() => {
        throw new Error('Tracking error');
      });
      
      const consoleWarn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      
      const middleware = createPerformanceTrackingMiddleware({ enabled: true });
      middleware(req, res, next);
      
      setTimeout(() => {
        res.end();
        expect(consoleWarn).toHaveBeenCalledWith(
          'Failed to record API performance:',
          'Tracking error'
        );
        consoleWarn.mockRestore();
        done();
      }, 10);
    });
  });

  describe('Response Time Measurement', () => {
    test('should measure response time accurately', (done) => {
      const middleware = createPerformanceTrackingMiddleware({ enabled: true });
      middleware(req, res, next);
      
      const delay = 50;
      setTimeout(() => {
        res.end();
        
        const call = performanceTestingService.recordApiCall.mock.calls[0][0];
        expect(call.responseTime).toBeGreaterThanOrEqual(delay - 10); // Allow 10ms tolerance
        expect(call.responseTime).toBeLessThan(delay + 50);
        done();
      }, delay);
    });

    test('should track response times for different status codes', (done) => {
      const statusCodes = [200, 404, 500];
      
      jest.clearAllMocks();

      statusCodes.forEach((statusCode) => {
        const middleware = createPerformanceTrackingMiddleware({ enabled: true });
        const statusReq = { ...req };
        const statusRes = {
          end: jest.fn(),
          getHeader: jest.fn(),
          statusCode
        };
        const statusNext = jest.fn();
        
        middleware(statusReq, statusRes, statusNext);
        statusRes.end();
      });
      
      // Wait for all calls to complete
      setTimeout(() => {
        const calls = performanceTestingService.recordApiCall.mock.calls;
        expect(calls.some(call => call[0].statusCode === 200)).toBe(true);
        expect(calls.some(call => call[0].statusCode === 404)).toBe(true);
        expect(calls.some(call => call[0].statusCode === 500)).toBe(true);
        done();
      }, 50);
    });
  });

  describe('getTrackingConfig', () => {
    test('should return tracking configuration', () => {
      const config = getTrackingConfig();
      
      expect(config).toHaveProperty('enabled');
      expect(config).toHaveProperty('excludedPaths');
      expect(config).toHaveProperty('slowRequestThreshold');
      expect(typeof config.enabled).toBe('boolean');
      expect(Array.isArray(config.excludedPaths)).toBe(true);
      expect(typeof config.slowRequestThreshold).toBe('number');
    });

    test('should include default excluded paths', () => {
      const config = getTrackingConfig();
      
      expect(config.excludedPaths).toContain('/health');
      expect(config.excludedPaths).toContain('/favicon.ico');
    });

    test('should have sensible default threshold', () => {
      const config = getTrackingConfig();
      
      expect(config.slowRequestThreshold).toBe(500);
    });
  });

  describe('Endpoint Tracking', () => {
    test('should include endpoint path in tracking data', (done) => {
      const middleware = createPerformanceTrackingMiddleware({ enabled: true });
      req.path = '/api/news/category/tech';
      middleware(req, res, next);
      
      setTimeout(() => {
        res.end();
        
        expect(performanceTestingService.recordApiCall).toHaveBeenCalledWith(
          expect.objectContaining({
            endpoint: expect.stringContaining('/api/news/category/tech')
          })
        );
        done();
      }, 10);
    });

    test('should include HTTP method in endpoint', (done) => {
      const middleware = createPerformanceTrackingMiddleware({ enabled: true });
      req.method = 'POST';
      middleware(req, res, next);
      
      setTimeout(() => {
        res.end();
        
        expect(performanceTestingService.recordApiCall).toHaveBeenCalledWith(
          expect.objectContaining({
            endpoint: expect.stringContaining('POST')
          })
        );
        done();
      }, 10);
    });
  });
});
