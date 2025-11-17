/**
 * Load Test for Monitoring and Availability Endpoints
 * Tests all 13 monitoring/availability endpoints under load
 * Simulates 1.5x user capacity (150 VUs) for 5 minutes
 * 
 * Run: k6 run tests/load/monitoring-endpoints.js
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const responseTime = new Trend('response_time');
const availabilityMetric = new Trend('availability_percentage');

// Test configuration
export const options = {
  stages: [
    { duration: '1m', target: 50 },   // Ramp up to 50 VUs
    { duration: '2m', target: 150 },  // Ramp up to 150 VUs (1.5x capacity)
    { duration: '3m', target: 150 },  // Stay at 150 VUs
    { duration: '1m', target: 0 },    // Ramp down to 0 VUs
  ],
  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1000'], // 95% < 500ms, 99% < 1s
    http_req_failed: ['rate<0.05'],                  // Error rate < 5%
    errors: ['rate<0.05'],                           // Custom error rate < 5%
    availability_percentage: ['avg>99.5'],           // Avg availability > 99.5%
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  const endpoints = [
    // Health endpoints
    { method: 'GET', url: `${BASE_URL}/api/monitoring/health`, name: 'Health Check' },
    { method: 'GET', url: `${BASE_URL}/api/monitoring/health/detailed`, name: 'Detailed Health' },
    
    // Metrics endpoints
    { method: 'GET', url: `${BASE_URL}/api/monitoring/metrics`, name: 'Metrics' },
    { method: 'GET', url: `${BASE_URL}/api/monitoring/uptime`, name: 'Uptime' },
    { method: 'GET', url: `${BASE_URL}/api/monitoring/performance`, name: 'Performance' },
    
    // Downtime endpoints
    { method: 'GET', url: `${BASE_URL}/api/monitoring/downtime`, name: 'Downtime History' },
    
    // Availability endpoints
    { method: 'GET', url: `${BASE_URL}/api/monitoring/availability/current`, name: 'Current Availability' },
    { method: 'GET', url: `${BASE_URL}/api/monitoring/availability/summary`, name: 'Availability Summary' },
    { method: 'GET', url: `${BASE_URL}/api/monitoring/availability/daily?days=7`, name: 'Daily Availability' },
    { method: 'GET', url: `${BASE_URL}/api/monitoring/availability/monthly?year=2025&month=11`, name: 'Monthly Availability' },
    { method: 'GET', url: `${BASE_URL}/api/monitoring/availability/sla`, name: 'SLA Compliance' },
    { method: 'GET', url: `${BASE_URL}/api/monitoring/downtime/report`, name: 'Downtime Report' },
  ];

  // Test each endpoint
  endpoints.forEach(endpoint => {
    const startTime = Date.now();
    const res = http.get(endpoint.url, {
      tags: { name: endpoint.name },
    });
    const duration = Date.now() - startTime;

    // Record response time
    responseTime.add(duration);

    // Check response
    const success = check(res, {
      'status is 200': (r) => r.status === 200,
      'response has data': (r) => r.body.length > 0,
      'response is JSON': (r) => {
        try {
          JSON.parse(r.body);
          return true;
        } catch (e) {
          return false;
        }
      },
    });

    // Record errors
    if (!success) {
      errorRate.add(1);
      console.log(`Error on ${endpoint.name}: ${res.status} - ${res.body}`);
    } else {
      errorRate.add(0);
    }

    // Extract availability percentage if available
    try {
      const body = JSON.parse(res.body);
      if (body.availability !== undefined) {
        availabilityMetric.add(body.availability);
      }
      if (body.availability_percentage !== undefined) {
        availabilityMetric.add(body.availability_percentage);
      }
    } catch (e) {
      // Not all endpoints return availability data
    }
  });

  // Random sleep between 1-3 seconds
  sleep(Math.random() * 2 + 1);
}

export function handleSummary(data) {
  return {
    'tests/load/results/monitoring-endpoints-summary.json': JSON.stringify(data, null, 2),
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}

function textSummary(data, options = {}) {
  const indent = options.indent || '';
  const enableColors = options.enableColors || false;
  
  let summary = '\n\n';
  summary += `${indent}Load Test Summary - Monitoring Endpoints\n`;
  summary += `${indent}${'='.repeat(50)}\n\n`;
  
  // Test execution
  summary += `${indent}Test Duration: ${(data.state.testRunDurationMs / 1000).toFixed(2)}s\n`;
  summary += `${indent}Virtual Users: ${data.metrics.vus.values.max}\n`;
  summary += `${indent}Iterations: ${data.metrics.iterations.values.count}\n\n`;
  
  // HTTP metrics
  summary += `${indent}HTTP Performance:\n`;
  summary += `${indent}  Requests: ${data.metrics.http_reqs.values.count}\n`;
  summary += `${indent}  Failed: ${data.metrics.http_req_failed.values.rate.toFixed(4)} (${(data.metrics.http_req_failed.values.rate * 100).toFixed(2)}%)\n`;
  summary += `${indent}  Duration (avg): ${data.metrics.http_req_duration.values.avg.toFixed(2)}ms\n`;
  summary += `${indent}  Duration (p95): ${data.metrics.http_req_duration.values['p(95)'].toFixed(2)}ms\n`;
  summary += `${indent}  Duration (p99): ${data.metrics.http_req_duration.values['p(99)'].toFixed(2)}ms\n\n`;
  
  // Custom metrics
  if (data.metrics.errors) {
    summary += `${indent}Custom Metrics:\n`;
    summary += `${indent}  Error Rate: ${(data.metrics.errors.values.rate * 100).toFixed(2)}%\n`;
  }
  if (data.metrics.availability_percentage) {
    summary += `${indent}  Avg Availability: ${data.metrics.availability_percentage.values.avg.toFixed(2)}%\n`;
  }
  
  summary += '\n';
  return summary;
}
