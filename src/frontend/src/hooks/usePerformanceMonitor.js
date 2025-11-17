/**
 * Performance Monitoring Hook
 * 
 * Tracks and reports Web Vitals and page load performance metrics:
 * - Largest Contentful Paint (LCP)
 * - First Input Delay (FID)
 * - Cumulative Layout Shift (CLS)
 * - Time to First Byte (TTFB)
 * - Navigation timing metrics
 * - Resource timing analysis
 * 
 * SM-20 Checkpoint 1: Performance Testing Infrastructure
 */

import { useEffect, useCallback, useRef } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

/**
 * Custom hook for performance monitoring
 * @param {Object} options - Configuration options
 * @param {boolean} options.enabled - Enable/disable monitoring (default: true)
 * @param {boolean} options.reportToBackend - Send metrics to backend (default: true)
 * @param {function} options.onMetric - Callback for each metric collected
 * @returns {Object} Performance monitoring utilities
 */
export const usePerformanceMonitor = (options = {}) => {
  const {
    enabled = true,
    reportToBackend = true,
    onMetric = null
  } = options;

  const metricsRef = useRef({
    lcp: null,
    fid: null,
    cls: null,
    ttfb: null,
    navigationTiming: null
  });

  const reportedRef = useRef({
    pageLoad: false,
    webVitals: false
  });

  /**
   * Send metrics to backend
   */
  const sendToBackend = useCallback(async (endpoint, data) => {
    if (!reportToBackend) return;

    try {
      await fetch(`${API_BASE_URL}/api/performance/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });
    } catch (error) {
      console.warn('Failed to send performance metrics:', error.message);
    }
  }, [reportToBackend]);

  /**
   * Measure Largest Contentful Paint (LCP)
   */
  const measureLCP = useCallback(() => {
    if (!enabled || typeof PerformanceObserver === 'undefined') return;

    try {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        
        if (lastEntry) {
          const lcp = Math.round(lastEntry.renderTime || lastEntry.loadTime);
          metricsRef.current.lcp = lcp;

          if (onMetric) {
            onMetric({ name: 'LCP', value: lcp, rating: getLCPRating(lcp) });
          }

          console.log(`📊 LCP: ${lcp}ms (${getLCPRating(lcp)})`);
        }
      });

      observer.observe({ entryTypes: ['largest-contentful-paint'] });

      return () => observer.disconnect();
    } catch (error) {
      console.warn('LCP measurement not supported:', error.message);
    }
  }, [enabled, onMetric]);

  /**
   * Measure First Input Delay (FID)
   */
  const measureFID = useCallback(() => {
    if (!enabled || typeof PerformanceObserver === 'undefined') return;

    try {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        
        entries.forEach((entry) => {
          const fid = Math.round(entry.processingStart - entry.startTime);
          metricsRef.current.fid = fid;

          if (onMetric) {
            onMetric({ name: 'FID', value: fid, rating: getFIDRating(fid) });
          }

          console.log(`📊 FID: ${fid}ms (${getFIDRating(fid)})`);
        });
      });

      observer.observe({ entryTypes: ['first-input'] });

      return () => observer.disconnect();
    } catch (error) {
      console.warn('FID measurement not supported:', error.message);
    }
  }, [enabled, onMetric]);

  /**
   * Measure Cumulative Layout Shift (CLS)
   */
  const measureCLS = useCallback(() => {
    if (!enabled || typeof PerformanceObserver === 'undefined') return;

    try {
      let clsValue = 0;
      let sessionValue = 0;
      let sessionEntries = [];

      const observer = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          if (!entry.hadRecentInput) {
            const firstSessionEntry = sessionEntries[0];
            const lastSessionEntry = sessionEntries[sessionEntries.length - 1];

            if (
              sessionValue &&
              entry.startTime - lastSessionEntry.startTime < 1000 &&
              entry.startTime - firstSessionEntry.startTime < 5000
            ) {
              sessionValue += entry.value;
              sessionEntries.push(entry);
            } else {
              sessionValue = entry.value;
              sessionEntries = [entry];
            }

            if (sessionValue > clsValue) {
              clsValue = sessionValue;
              const cls = Math.round(clsValue * 1000) / 1000;
              metricsRef.current.cls = cls;

              if (onMetric) {
                onMetric({ name: 'CLS', value: cls, rating: getCLSRating(cls) });
              }

              console.log(`📊 CLS: ${cls} (${getCLSRating(cls)})`);
            }
          }
        });
      });

      observer.observe({ entryTypes: ['layout-shift'] });

      return () => observer.disconnect();
    } catch (error) {
      console.warn('CLS measurement not supported:', error.message);
    }
  }, [enabled, onMetric]);

  /**
   * Measure Time to First Byte (TTFB)
   */
  const measureTTFB = useCallback(() => {
    if (!enabled || typeof performance === 'undefined') return;

    try {
      const navigationEntry = performance.getEntriesByType('navigation')[0];
      
      if (navigationEntry) {
        const ttfb = Math.round(navigationEntry.responseStart - navigationEntry.requestStart);
        metricsRef.current.ttfb = ttfb;

        if (onMetric) {
          onMetric({ name: 'TTFB', value: ttfb, rating: getTTFBRating(ttfb) });
        }

        console.log(`📊 TTFB: ${ttfb}ms (${getTTFBRating(ttfb)})`);
      }
    } catch (error) {
      console.warn('TTFB measurement not supported:', error.message);
    }
  }, [enabled, onMetric]);

  /**
   * Measure page load metrics
   */
  const measurePageLoad = useCallback(() => {
    if (!enabled || typeof performance === 'undefined') return;

    try {
      const navigationEntry = performance.getEntriesByType('navigation')[0];
      
      if (navigationEntry && !reportedRef.current.pageLoad) {
        const metrics = {
          url: window.location.href,
          loadTime: Math.round(navigationEntry.loadEventEnd - navigationEntry.fetchStart),
          domContentLoaded: Math.round(navigationEntry.domContentLoadedEventEnd - navigationEntry.fetchStart),
          firstPaint: null,
          firstContentfulPaint: null,
          userAgent: navigator.userAgent,
          connection: navigator.connection?.effectiveType || 'unknown'
        };

        // Get paint metrics
        const paintEntries = performance.getEntriesByType('paint');
        paintEntries.forEach((entry) => {
          if (entry.name === 'first-paint') {
            metrics.firstPaint = Math.round(entry.startTime);
          } else if (entry.name === 'first-contentful-paint') {
            metrics.firstContentfulPaint = Math.round(entry.startTime);
          }
        });

        metricsRef.current.navigationTiming = metrics;

        console.log('📊 Page Load Metrics:', metrics);

        // Report to backend
        sendToBackend('page-load', metrics);
        reportedRef.current.pageLoad = true;

        if (onMetric) {
          onMetric({ name: 'PageLoad', value: metrics.loadTime, metrics });
        }
      }
    } catch (error) {
      console.warn('Page load measurement failed:', error.message);
    }
  }, [enabled, onMetric, sendToBackend]);

  /**
   * Report all Web Vitals to backend
   */
  const reportWebVitals = useCallback(() => {
    if (!enabled || !reportToBackend || reportedRef.current.webVitals) return;

    // Wait a bit for all metrics to be collected
    setTimeout(() => {
      const vitals = {
        url: window.location.href,
        lcp: metricsRef.current.lcp,
        fid: metricsRef.current.fid,
        cls: metricsRef.current.cls,
        ttfb: metricsRef.current.ttfb
      };

      // Only report if we have at least one vital
      if (vitals.lcp || vitals.fid || vitals.cls || vitals.ttfb) {
        console.log('📊 Reporting Web Vitals:', vitals);
        sendToBackend('web-vitals', vitals);
        reportedRef.current.webVitals = true;
      }
    }, 5000); // Wait 5 seconds after page load
  }, [enabled, reportToBackend, sendToBackend]);

  /**
   * Get current metrics
   */
  const getMetrics = useCallback(() => {
    return { ...metricsRef.current };
  }, []);

  /**
   * Initialize monitoring
   */
  useEffect(() => {
    if (!enabled) return;

    // Measure TTFB immediately
    measureTTFB();

    // Start observing Web Vitals
    const cleanupLCP = measureLCP();
    const cleanupFID = measureFID();
    const cleanupCLS = measureCLS();

    // Measure page load on window load
    if (document.readyState === 'complete') {
      measurePageLoad();
      reportWebVitals();
    } else {
      window.addEventListener('load', () => {
        measurePageLoad();
        reportWebVitals();
      });
    }

    // Cleanup
    return () => {
      if (cleanupLCP) cleanupLCP();
      if (cleanupFID) cleanupFID();
      if (cleanupCLS) cleanupCLS();
    };
  }, [enabled, measureLCP, measureFID, measureCLS, measureTTFB, measurePageLoad, reportWebVitals]);

  return {
    getMetrics,
    measurePageLoad,
    reportWebVitals
  };
};

/**
 * Get rating for LCP
 */
function getLCPRating(value) {
  if (value <= 2500) return 'good';
  if (value <= 4000) return 'needs-improvement';
  return 'poor';
}

/**
 * Get rating for FID
 */
function getFIDRating(value) {
  if (value <= 100) return 'good';
  if (value <= 300) return 'needs-improvement';
  return 'poor';
}

/**
 * Get rating for CLS
 */
function getCLSRating(value) {
  if (value <= 0.1) return 'good';
  if (value <= 0.25) return 'needs-improvement';
  return 'poor';
}

/**
 * Get rating for TTFB
 */
function getTTFBRating(value) {
  if (value <= 600) return 'good';
  if (value <= 1000) return 'needs-improvement';
  return 'poor';
}

export default usePerformanceMonitor;
