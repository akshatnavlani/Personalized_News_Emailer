/**
 * Unit Tests for XSS Sanitization Service
 * 
 * Tests comprehensive XSS protection functionality including:
 * - HTML sanitization at different security levels
 * - URL sanitization
 * - Object and array sanitization
 * - Content validation
 * - Threat detection and statistics
 * 
 * SM-19 Checkpoint 2: Enhanced XSS Protection
 */

// No mocking needed - sanitize-html works natively in Node.js

const {
  xssSanitizationService,
  SANITIZATION_LEVELS,
  XSSSanitizationService
} = require('../../../../src/backend/src/services/xssSanitizationService');

describe('XSSSanitizationService', () => {
  beforeEach(() => {
    // Reset stats before each test
    xssSanitizationService.resetStats();
  });

  describe('sanitizeHTML', () => {
    it('should remove script tags in strict mode', () => {
      const malicious = 'Hello<script>alert("XSS")</script>World';
      const result = xssSanitizationService.sanitizeHTML(malicious, SANITIZATION_LEVELS.STRICT);
      
      expect(result).toBe('HelloWorld');
      expect(result).not.toContain('<script>');
    });

    it('should allow basic formatting in moderate mode', () => {
      const input = '<p>Hello <b>World</b></p>';
      const result = xssSanitizationService.sanitizeHTML(input, SANITIZATION_LEVELS.MODERATE);
      
      expect(result).toContain('<b>');
      expect(result).toContain('</b>');
    });

    it('should remove dangerous attributes in moderate mode', () => {
      const malicious = '<p onclick="alert(\'XSS\')">Click me</p>';
      const result = xssSanitizationService.sanitizeHTML(malicious, SANITIZATION_LEVELS.MODERATE);
      
      expect(result).not.toContain('onclick');
      expect(result).toContain('Click me');
    });

    it('should allow links in permissive mode', () => {
      const input = '<a href="https://example.com">Link</a>';
      const result = xssSanitizationService.sanitizeHTML(input, SANITIZATION_LEVELS.PERMISSIVE);
      
      expect(result).toContain('<a');
      expect(result).toContain('href="https://example.com"');
    });

    it('should remove javascript: URIs in links', () => {
      const malicious = '<a href="javascript:alert(\'XSS\')">Click</a>';
      const result = xssSanitizationService.sanitizeHTML(malicious, SANITIZATION_LEVELS.PERMISSIVE);
      
      expect(result).not.toContain('javascript:');
    });

    it('should allow email-safe HTML', () => {
      const emailHTML = '<table><tr><td style="color: red;">Cell</td></tr></table>';
      const result = xssSanitizationService.sanitizeHTML(emailHTML, SANITIZATION_LEVELS.EMAIL);
      
      expect(result).toContain('<table>');
      expect(result).toContain('Cell');
    });

    it('should handle empty or null input', () => {
      expect(xssSanitizationService.sanitizeHTML('')).toBe('');
      expect(xssSanitizationService.sanitizeHTML(null)).toBe('');
      expect(xssSanitizationService.sanitizeHTML(undefined)).toBe('');
    });

    it('should track sanitization statistics', () => {
      xssSanitizationService.sanitizeHTML('test', SANITIZATION_LEVELS.STRICT);
      xssSanitizationService.sanitizeHTML('test2', SANITIZATION_LEVELS.MODERATE);
      
      const stats = xssSanitizationService.getStats();
      expect(stats.totalSanitizations).toBe(2);
    });

    it('should detect and count threats blocked', () => {
      const malicious = '<script>alert("XSS")</script>';
      xssSanitizationService.sanitizeHTML(malicious, SANITIZATION_LEVELS.STRICT);
      
      const stats = xssSanitizationService.getStats();
      expect(stats.threatsBlocked).toBeGreaterThan(0);
      expect(stats.lastThreatTime).toBeTruthy();
    });
  });

  describe('sanitizeText', () => {
    it('should strip all HTML tags', () => {
      const input = '<p>Hello <b>World</b></p>';
      const result = xssSanitizationService.sanitizeText(input);
      
      expect(result).toBe('Hello World');
      expect(result).not.toContain('<');
      expect(result).not.toContain('>');
    });

    it('should remove script tags completely', () => {
      const malicious = 'Text<script>alert("XSS")</script>More text';
      const result = xssSanitizationService.sanitizeText(malicious);
      
      expect(result).toBe('TextMore text');
    });
  });

  describe('sanitizeUserInput', () => {
    it('should allow moderate formatting', () => {
      const input = 'Hello <strong>there</strong>!';
      const result = xssSanitizationService.sanitizeUserInput(input);
      
      expect(result).toContain('<strong>');
    });

    it('should remove dangerous content', () => {
      const malicious = '<img src=x onerror="alert(\'XSS\')">';
      const result = xssSanitizationService.sanitizeUserInput(malicious);
      
      expect(result).not.toContain('onerror');
    });
  });

  describe('sanitizeRichText', () => {
    it('should allow headings and lists', () => {
      const input = '<h1>Title</h1><ul><li>Item</li></ul>';
      const result = xssSanitizationService.sanitizeRichText(input);
      
      expect(result).toContain('<h1>');
      expect(result).toContain('<ul>');
      expect(result).toContain('<li>');
    });

    it('should allow code blocks', () => {
      const input = '<pre><code>console.log("test");</code></pre>';
      const result = xssSanitizationService.sanitizeRichText(input);
      
      expect(result).toContain('<pre>');
      expect(result).toContain('<code>');
    });
  });

  describe('sanitizeEmail', () => {
    it('should allow tables with styling', () => {
      const input = '<table style="width: 100%;"><tr><td>Data</td></tr></table>';
      const result = xssSanitizationService.sanitizeEmail(input);
      
      expect(result).toContain('<table');
      expect(result).toContain('style');
    });

    it('should allow images with attributes', () => {
      const input = '<img src="https://example.com/image.png" alt="Logo" width="100">';
      const result = xssSanitizationService.sanitizeEmail(input);
      
      expect(result).toContain('<img');
      expect(result).toContain('src=');
      expect(result).toContain('alt=');
    });
  });

  describe('sanitizeURL', () => {
    it('should allow http URLs', () => {
      const url = 'http://example.com/page';
      const result = xssSanitizationService.sanitizeURL(url);
      
      expect(result).toBe(url);
    });

    it('should allow https URLs', () => {
      const url = 'https://example.com/page';
      const result = xssSanitizationService.sanitizeURL(url);
      
      expect(result).toBe(url);
    });

    it('should block javascript: URLs', () => {
      const malicious = 'javascript:alert("XSS")';
      const result = xssSanitizationService.sanitizeURL(malicious);
      
      expect(result).toBeNull();
    });

    it('should block data: URLs', () => {
      const malicious = 'data:text/html,<script>alert("XSS")</script>';
      const result = xssSanitizationService.sanitizeURL(malicious);
      
      expect(result).toBeNull();
    });

    it('should allow mailto: URLs', () => {
      const url = 'mailto:user@example.com';
      const result = xssSanitizationService.sanitizeURL(url);
      
      expect(result).toBe(url);
    });

    it('should allow tel: URLs', () => {
      const url = 'tel:+1234567890';
      const result = xssSanitizationService.sanitizeURL(url);
      
      expect(result).toBe(url);
    });

    it('should allow relative URLs', () => {
      const url = '/path/to/page';
      const result = xssSanitizationService.sanitizeURL(url);
      
      expect(result).toBe(url);
    });

    it('should block protocol-relative URLs with javascript', () => {
      const malicious = '//example.com/javascript:alert(1)';
      const result = xssSanitizationService.sanitizeURL(malicious);
      
      expect(result).toBeNull();
    });

    it('should handle null and undefined', () => {
      expect(xssSanitizationService.sanitizeURL(null)).toBeNull();
      expect(xssSanitizationService.sanitizeURL(undefined)).toBeNull();
      expect(xssSanitizationService.sanitizeURL('')).toBeNull();
    });

    it('should remove whitespace and control characters', () => {
      const url = '  https://example.com  ';
      const result = xssSanitizationService.sanitizeURL(url);
      
      expect(result).toBe('https://example.com');
    });
  });

  describe('sanitizeObject', () => {
    it('should sanitize all string fields', () => {
      const obj = {
        name: '<script>alert("XSS")</script>John',
        bio: 'Hello <b>World</b>'
      };
      
      const result = xssSanitizationService.sanitizeObject(obj, {
        name: SANITIZATION_LEVELS.STRICT,
        bio: SANITIZATION_LEVELS.MODERATE
      });
      
      expect(result.name).toBe('John');
      expect(result.bio).toContain('<b>');
    });

    it('should handle nested objects', () => {
      const obj = {
        user: {
          name: '<script>XSS</script>Alice',
          profile: {
            bio: '<p>Developer</p>'
          }
        }
      };
      
      const result = xssSanitizationService.sanitizeObject(obj, {
        name: SANITIZATION_LEVELS.STRICT,
        bio: SANITIZATION_LEVELS.MODERATE
      });
      
      expect(result.user.name).toBe('Alice');
      expect(result.user.profile.bio).toContain('<p>');
    });
  });

  describe('sanitizeArray', () => {
    it('should sanitize all strings in array', () => {
      const arr = [
        '<script>XSS</script>Item 1',
        'Item <b>2</b>',
        'Item 3'
      ];
      
      const result = xssSanitizationService.sanitizeArray(arr, SANITIZATION_LEVELS.MODERATE);
      
      expect(result[0]).toBe('Item 1');
      expect(result[1]).toContain('<b>');
      expect(result[2]).toBe('Item 3');
    });

    it('should handle empty array', () => {
      const result = xssSanitizationService.sanitizeArray([]);
      
      expect(result).toEqual([]);
    });

    it('should handle non-string items', () => {
      const arr = ['<b>text</b>', 123, true, null];
      const result = xssSanitizationService.sanitizeArray(arr);
      
      expect(result[0]).toContain('<b>');
      expect(result[1]).toBe(123);
      expect(result[2]).toBe(true);
      expect(result[3]).toBe(null);
    });
  });

  describe('validateContent', () => {
    it('should detect script tags', () => {
      const malicious = '<script>alert("XSS")</script>';
      const result = xssSanitizationService.validateContent(malicious);
      
      expect(result.isSafe).toBe(false);
      expect(result.threats.length).toBeGreaterThan(0);
    });

    it('should detect javascript: URIs', () => {
      const malicious = '<a href="javascript:alert(1)">Click</a>';
      const result = xssSanitizationService.validateContent(malicious);
      
      expect(result.isSafe).toBe(false);
      expect(result.threats.length).toBeGreaterThan(0);
    });

    it('should detect dangerous event handlers', () => {
      const malicious = '<img onerror="alert(1)" src=x>';
      const result = xssSanitizationService.validateContent(malicious);
      
      expect(result.isSafe).toBe(false);
      expect(result.threats).toContain('Dangerous attribute: onerror');
    });

    it('should validate safe content', () => {
      const safe = '<p>This is <b>safe</b> content</p>';
      const result = xssSanitizationService.validateContent(safe);
      
      expect(result.isSafe).toBe(true);
      expect(result.threats).toEqual([]);
    });

    it('should detect iframe tags', () => {
      const malicious = '<iframe src="evil.com"></iframe>';
      const result = xssSanitizationService.validateContent(malicious);
      
      expect(result.isSafe).toBe(false);
    });

    it('should detect eval calls', () => {
      const malicious = 'eval(malicious_code)';
      const result = xssSanitizationService.validateContent(malicious);
      
      expect(result.isSafe).toBe(false);
    });

    it('should handle empty content', () => {
      const result = xssSanitizationService.validateContent('');
      
      expect(result.isSafe).toBe(true);
      expect(result.threats).toEqual([]);
    });
  });

  describe('getStats', () => {
    it('should return statistics object', () => {
      const stats = xssSanitizationService.getStats();
      
      expect(stats).toHaveProperty('totalSanitizations');
      expect(stats).toHaveProperty('threatsBlocked');
      expect(stats).toHaveProperty('lastThreatTime');
      expect(stats).toHaveProperty('uptime');
    });

    it('should track total sanitizations', () => {
      xssSanitizationService.sanitizeText('test1');
      xssSanitizationService.sanitizeText('test2');
      xssSanitizationService.sanitizeText('test3');
      
      const stats = xssSanitizationService.getStats();
      expect(stats.totalSanitizations).toBe(3);
    });
  });

  describe('resetStats', () => {
    it('should reset all statistics', () => {
      xssSanitizationService.sanitizeHTML('<script>XSS</script>', SANITIZATION_LEVELS.STRICT);
      xssSanitizationService.resetStats();
      
      const stats = xssSanitizationService.getStats();
      expect(stats.totalSanitizations).toBe(0);
      expect(stats.threatsBlocked).toBe(0);
      expect(stats.lastThreatTime).toBeNull();
    });
  });

  describe('XSS Attack Vectors', () => {
    it('should block XSS via img src', () => {
      const malicious = '<img src="x" onerror="alert(1)">';
      const result = xssSanitizationService.sanitizeText(malicious);
      
      expect(result).not.toContain('onerror');
    });

    it('should block XSS via SVG', () => {
      const malicious = '<svg onload="alert(1)"></svg>';
      const result = xssSanitizationService.sanitizeText(malicious);
      
      expect(result).not.toContain('onload');
      expect(result).not.toContain('<svg');
    });

    it('should block XSS via style tags', () => {
      const malicious = '<style>@import url("evil.css");</style>';
      const result = xssSanitizationService.sanitizeText(malicious);
      
      expect(result).not.toContain('<style>');
    });

    it('should block XSS via meta refresh', () => {
      const malicious = '<meta http-equiv="refresh" content="0;url=javascript:alert(1)">';
      const result = xssSanitizationService.sanitizeText(malicious);
      
      expect(result).not.toContain('<meta');
    });

    it('should block XSS via object/embed tags', () => {
      const malicious = '<object data="javascript:alert(1)"></object>';
      const result = xssSanitizationService.sanitizeText(malicious);
      
      expect(result).not.toContain('<object');
    });
  });
});
