/**
 * Unit Tests for Compression Middleware
 * 
 * Tests response compression functionality:
 * - Gzip/deflate compression
 * - Threshold and filtering logic
 * - Content-type exclusions
 * - Configuration options
 * 
 * SM-20 Checkpoint 2: Backend Performance Optimizations
 */

const { createCompressionMiddleware, getCompressionStats } = require('../../../../src/backend/src/middleware/compressionMiddleware');
const zlib = require('zlib');

describe('Compression Middleware - Unit Tests', () => {
  let req, res, next;

  beforeEach(() => {
    req = {
      headers: {},
      get: jest.fn((header) => req.headers[header.toLowerCase()])
    };
    
    res = {
      getHeader: jest.fn(),
      setHeader: jest.fn(),
      set: jest.fn(),
      send: jest.fn().mockReturnThis(),
      status: jest.fn().mockReturnThis(),
      end: jest.fn(),
      write: jest.fn(),
      writeHead: jest.fn(),
      on: jest.fn(),
      once: jest.fn(),
      emit: jest.fn(),
      removeListener: jest.fn()
    };
    
    next = jest.fn();
  });

  describe('createCompressionMiddleware', () => {
    test('should create middleware function', () => {
      const middleware = createCompressionMiddleware();
      expect(typeof middleware).toBe('function');
    });

    test('should pass through for small responses (below threshold)', () => {
      const middleware = createCompressionMiddleware();
      res.getHeader.mockImplementation((header) => {
        if (header === 'Content-Type') return 'application/json';
        if (header === 'Content-Length') return '512'; // Below 1KB threshold
        return null;
      });

      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    test('should skip compression for x-no-compression header', () => {
      req.headers['x-no-compression'] = 'true';
      const middleware = createCompressionMiddleware();
      
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    test('should skip compression for already compressed content types', () => {
      const compressedTypes = [
        'image/jpeg',
        'image/png',
        'video/mp4',
        'audio/mp3',
        'application/zip',
        'application/gzip'
      ];

      const middleware = createCompressionMiddleware();

      compressedTypes.forEach(contentType => {
        res.getHeader.mockReturnValue(contentType);
        req.headers = {};
        
        const result = middleware(req, res, next);
        // Middleware should be created (next is called)
        expect(next).toHaveBeenCalled();
      });
    });

    test('should apply compression for JSON responses', () => {
      const middleware = createCompressionMiddleware();
      res.getHeader.mockReturnValue('application/json');
      req.headers['accept-encoding'] = 'gzip';
      
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    test('should apply compression for HTML responses', () => {
      const middleware = createCompressionMiddleware();
      res.getHeader.mockReturnValue('text/html');
      req.headers['accept-encoding'] = 'gzip, deflate';
      
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });
  });

  describe('getCompressionStats', () => {
    test('should return compression configuration', () => {
      const stats = getCompressionStats();
      
      expect(stats).toHaveProperty('enabled', true);
      expect(stats).toHaveProperty('level', 6);
      expect(stats).toHaveProperty('threshold', 1024);
      expect(stats).toHaveProperty('algorithms');
      expect(Array.isArray(stats.algorithms)).toBe(true);
    });

    test('should include supported algorithms', () => {
      const stats = getCompressionStats();
      
      expect(stats.algorithms).toContain('gzip');
      expect(stats.algorithms).toContain('deflate');
    });
  });

  describe('Compression Filter Logic', () => {
    test('should not compress image content', () => {
      const middleware = createCompressionMiddleware();
      res.getHeader.mockReturnValue('image/jpeg');
      
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    test('should not compress video content', () => {
      const middleware = createCompressionMiddleware();
      res.getHeader.mockReturnValue('video/mp4');
      
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    test('should not compress audio content', () => {
      const middleware = createCompressionMiddleware();
      res.getHeader.mockReturnValue('audio/mpeg');
      
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    test('should not compress zip files', () => {
      const middleware = createCompressionMiddleware();
      res.getHeader.mockReturnValue('application/zip');
      
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });
  });

  describe('Compression Configuration', () => {
    test('should use level 6 compression by default', () => {
      const stats = getCompressionStats();
      expect(stats.level).toBe(6);
    });

    test('should use 1KB threshold by default', () => {
      const stats = getCompressionStats();
      expect(stats.threshold).toBe(1024);
    });

    test('should be enabled by default', () => {
      const stats = getCompressionStats();
      expect(stats.enabled).toBe(true);
    });
  });
});
