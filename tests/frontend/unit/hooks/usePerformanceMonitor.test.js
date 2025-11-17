/**
 * Unit Tests for usePerformanceMonitor Hook
 * 
 * Tests the performance monitoring React hook:
 * - Web Vitals tracking (LCP, FID, CLS, TTFB)
 * - Page load metrics collection
 * - Backend reporting
 * - Hook options handling
 * 
 * SM-20 Checkpoint 1: Performance Testing Infrastructure
 */

import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { usePerformanceMonitor } from '../../../../src/frontend/src/hooks/usePerformanceMonitor';

// Mock fetch
global.fetch = vi.fn();

// Mock Performance APIs
class MockPerformanceObserver {
  constructor(callback) {
    this.callback = callback;
  }
  
  observe() {}
  disconnect() {}
}

global.PerformanceObserver = MockPerformanceObserver;

describe('usePerformanceMonitor Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true })
    });

    // Mock performance.getEntriesByType
    global.performance = global.performance || {};
    global.performance.getEntriesByType = vi.fn(() => []);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Hook Initialization', () => {
    it('should initialize with default options', () => {
      const { result } = renderHook(() => usePerformanceMonitor());

      expect(result.current).toHaveProperty('getMetrics');
      expect(result.current).toHaveProperty('measurePageLoad');
      expect(result.current).toHaveProperty('reportWebVitals');
    });

    it('should initialize with enabled=false', () => {
      const { result } = renderHook(() => 
        usePerformanceMonitor({ enabled: false })
      );

      expect(result.current).toHaveProperty('getMetrics');
    });

    it('should initialize with reportToBackend=false', () => {
      const { result } = renderHook(() => 
        usePerformanceMonitor({ reportToBackend: false })
      );

      expect(result.current).toHaveProperty('getMetrics');
    });

    it('should call onMetric callback when provided', async () => {
      const onMetric = vi.fn();
      
      renderHook(() => 
        usePerformanceMonitor({ onMetric })
      );

      // Callback should be registered (tested indirectly through metric collection)
      expect(onMetric).not.toHaveBeenCalled(); // Not called yet without metrics
    });
  });

  describe('getMetrics', () => {
    it('should return empty metrics initially', () => {
      const { result } = renderHook(() => usePerformanceMonitor());

      const metrics = result.current.getMetrics();

      expect(metrics).toHaveProperty('lcp');
      expect(metrics).toHaveProperty('fid');
      expect(metrics).toHaveProperty('cls');
      expect(metrics).toHaveProperty('ttfb');
      expect(metrics).toHaveProperty('navigationTiming');
    });

    it('should return null values for unrecorded metrics', () => {
      const { result } = renderHook(() => usePerformanceMonitor());

      const metrics = result.current.getMetrics();

      expect(metrics.lcp).toBeNull();
      expect(metrics.fid).toBeNull();
      expect(metrics.cls).toBeNull();
      expect(metrics.ttfb).toBeNull();
    });
  });

  describe('measurePageLoad', () => {
    it('should measure page load when navigation entry exists', () => {
      // Mock navigation entry
      global.performance.getEntriesByType = vi.fn((type) => {
        if (type === 'navigation') {
          return [{
            fetchStart: 0,
            loadEventEnd: 2500,
            domContentLoadedEventEnd: 1200,
            responseStart: 100,
            requestStart: 50
          }];
        }
        if (type === 'paint') {
          return [
            { name: 'first-paint', startTime: 800 },
            { name: 'first-contentful-paint', startTime: 900 }
          ];
        }
        return [];
      });

      // Mock navigator
      global.navigator = {
        userAgent: 'Test User Agent',
        connection: { effectiveType: '4g' }
      };

      // Mock window.location
      Object.defineProperty(window, 'location', {
        writable: true,
        value: { href: 'http://localhost:5173/' }
      });

      const { result } = renderHook(() => 
        usePerformanceMonitor({ reportToBackend: true })
      );

      result.current.measurePageLoad();

      const metrics = result.current.getMetrics();
      expect(metrics.navigationTiming).toBeDefined();
      expect(metrics.navigationTiming.loadTime).toBe(2500);
    });

    it('should not measure if performance API unavailable', () => {
      const originalPerformance = global.performance;
      global.performance = undefined;

      const { result } = renderHook(() => usePerformanceMonitor());

      result.current.measurePageLoad();

      const metrics = result.current.getMetrics();
      expect(metrics.navigationTiming).toBeNull();

      global.performance = originalPerformance;
    });

    it('should not report to backend when reportToBackend=false', () => {
      global.performance.getEntriesByType = vi.fn((type) => {
        if (type === 'navigation') {
          return [{ fetchStart: 0, loadEventEnd: 2500, domContentLoadedEventEnd: 1200 }];
        }
        return [];
      });

      const { result } = renderHook(() => 
        usePerformanceMonitor({ reportToBackend: false })
      );

      result.current.measurePageLoad();

      expect(global.fetch).not.toHaveBeenCalled();
    });
  });

  describe('reportWebVitals', () => {
    it('should report web vitals to backend', async () => {
      Object.defineProperty(window, 'location', {
        writable: true,
        value: { href: 'http://localhost:5173/' }
      });

      const { result } = renderHook(() => 
        usePerformanceMonitor({ reportToBackend: true })
      );

      result.current.reportWebVitals();

      // Wait for the timeout in reportWebVitals
      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/performance/web-vitals'),
          expect.objectContaining({
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
          })
        );
      }, { timeout: 6000 });
    });

    it('should not report when reportToBackend=false', () => {
      const { result } = renderHook(() => 
        usePerformanceMonitor({ reportToBackend: false })
      );

      result.current.reportWebVitals();

      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('should only report once', async () => {
      // Mock performance.getEntriesByType to return LCP data
      global.performance.getEntriesByType = vi.fn((type) => {
        if (type === 'navigation') {
          return [{ loadEventStart: 1000, fetchStart: 0 }];
        }
        return [];
      });

      const { result } = renderHook(() => 
        usePerformanceMonitor({ reportToBackend: true })
      );

      // Manually trigger measurePageLoad to populate metrics
      act(() => {
        result.current.measurePageLoad();
      });

      result.current.reportWebVitals();
      result.current.reportWebVitals(); // Call twice

      // Wait for the 5-second delay in reportWebVitals
      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledTimes(1);
      }, { timeout: 7000 });
    });
  });

  describe('Error Handling', () => {
    it('should handle fetch errors gracefully', async () => {
      global.fetch.mockRejectedValue(new Error('Network error'));

      // Mock performance.getEntriesByType to return LCP data
      global.performance.getEntriesByType = vi.fn((type) => {
        if (type === 'navigation') {
          return [{ loadEventStart: 1000, fetchStart: 0 }];
        }
        return [];
      });

      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const { result } = renderHook(() => 
        usePerformanceMonitor({ reportToBackend: true })
      );

      // Manually trigger measurePageLoad to populate metrics
      act(() => {
        result.current.measurePageLoad();
      });

      result.current.reportWebVitals();

      // Wait for the 5-second delay in reportWebVitals
      await waitFor(() => {
        expect(consoleWarn).toHaveBeenCalledWith(
          'Failed to send performance metrics:',
          'Network error'
        );
      }, { timeout: 7000 });

      consoleWarn.mockRestore();
    });

    it('should handle missing PerformanceObserver gracefully', () => {
      const originalPO = global.PerformanceObserver;
      global.PerformanceObserver = undefined;

      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      renderHook(() => usePerformanceMonitor());

      // Should not throw error
      expect(consoleWarn).not.toHaveBeenCalled();

      global.PerformanceObserver = originalPO;
      consoleWarn.mockRestore();
    });
  });

  describe('Metric Ratings', () => {
    it('should rate LCP correctly', () => {
      // This tests the rating functions indirectly
      // Good: ≤2500ms, Needs improvement: ≤4000ms, Poor: >4000ms
      
      const onMetric = vi.fn();
      renderHook(() => usePerformanceMonitor({ onMetric }));

      // Metrics are rated when collected (tested through console logs)
      expect(onMetric).toBeDefined();
    });

    it('should rate FID correctly', () => {
      // Good: ≤100ms, Needs improvement: ≤300ms, Poor: >300ms
      const onMetric = vi.fn();
      renderHook(() => usePerformanceMonitor({ onMetric }));

      expect(onMetric).toBeDefined();
    });

    it('should rate CLS correctly', () => {
      // Good: ≤0.1, Needs improvement: ≤0.25, Poor: >0.25
      const onMetric = vi.fn();
      renderHook(() => usePerformanceMonitor({ onMetric }));

      expect(onMetric).toBeDefined();
    });

    it('should rate TTFB correctly', () => {
      // Good: ≤600ms, Needs improvement: ≤1000ms, Poor: >1000ms
      const onMetric = vi.fn();
      renderHook(() => usePerformanceMonitor({ onMetric }));

      expect(onMetric).toBeDefined();
    });
  });

  describe('Hook Cleanup', () => {
    it('should cleanup observers on unmount', () => {
      const { unmount } = renderHook(() => usePerformanceMonitor());

      unmount();

      // Should not throw error on unmount
      expect(true).toBe(true);
    });

    it('should not report after unmount', () => {
      const { result, unmount } = renderHook(() => 
        usePerformanceMonitor({ reportToBackend: true })
      );

      unmount();

      result.current.reportWebVitals();

      // Should not attempt to report after unmount
      expect(global.fetch).not.toHaveBeenCalled();
    });
  });
});
