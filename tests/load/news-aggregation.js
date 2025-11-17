/**
 * Load Test for News Aggregation Endpoints
 * Tests article fetching and category filtering under load
 * Simulates 1.5x user capacity (150 VUs) for 5 minutes
 * 
 * Run: k6 run tests/load/news-aggregation.js
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const responseTime = new Trend('response_time');
const articlesReturned = new Trend('articles_returned');
const articlesFetched = new Counter('articles_fetched');

// Test configuration
export const options = {
  stages: [
    { duration: '1m', target: 50 },   // Ramp up to 50 VUs
    { duration: '2m', target: 150 },  // Ramp up to 150 VUs (1.5x capacity)
    { duration: '3m', target: 150 },  // Stay at 150 VUs
    { duration: '1m', target: 0 },    // Ramp down to 0 VUs
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000', 'p(99)<3000'], // RSS fetching is slower
    http_req_failed: ['rate<0.05'],                   // Error rate < 5%
    errors: ['rate<0.05'],                            // Custom error rate < 5%
    articles_returned: ['avg>5'],                     // Average > 5 articles per request
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

// Available RSS categories from the system
const CATEGORIES = [
  'india-news',
  'world-news',
  'cricket',
  'entertainment',
  'lifestyle',
  'education',
  'business',
  'astrology',
  'sports',
  'opinion',
  'cities',
  'photos'
];

export default function () {
  // Test 1: Fetch all articles (no category filter)
  testAllArticles();
  sleep(1);
  
  // Test 2: Fetch articles by category
  testCategoryArticles();
  sleep(1);
  
  // Test 3: Fetch articles with keywords
  testKeywordFiltering();
  sleep(1);
}

function testAllArticles() {
  const startTime = Date.now();
  const res = http.get(`${BASE_URL}/api/news/articles`, {
    tags: { name: 'All Articles' },
  });
  const duration = Date.now() - startTime;
  responseTime.add(duration);

  const success = check(res, {
    'status is 200': (r) => r.status === 200,
    'response is JSON': (r) => {
      try {
        JSON.parse(r.body);
        return true;
      } catch (e) {
        return false;
      }
    },
    'has articles array': (r) => {
      try {
        const body = JSON.parse(r.body);
        return Array.isArray(body.articles);
      } catch (e) {
        return false;
      }
    },
  });

  if (!success) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
    try {
      const body = JSON.parse(res.body);
      const count = body.articles.length;
      articlesReturned.add(count);
      articlesFetched.add(count);
    } catch (e) {
      // Ignore parse errors
    }
  }
}

function testCategoryArticles() {
  // Pick a random category
  const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
  
  const startTime = Date.now();
  const res = http.get(`${BASE_URL}/api/news/articles?category=${category}`, {
    tags: { name: 'Category Articles', category: category },
  });
  const duration = Date.now() - startTime;
  responseTime.add(duration);

  const success = check(res, {
    'status is 200': (r) => r.status === 200,
    'response is JSON': (r) => {
      try {
        JSON.parse(r.body);
        return true;
      } catch (e) {
        return false;
      }
    },
    'has articles array': (r) => {
      try {
        const body = JSON.parse(r.body);
        return Array.isArray(body.articles);
      } catch (e) {
        return false;
      }
    },
  });

  if (!success) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
    try {
      const body = JSON.parse(res.body);
      const count = body.articles.length;
      articlesReturned.add(count);
      articlesFetched.add(count);
    } catch (e) {
      // Ignore parse errors
    }
  }
}

function testKeywordFiltering() {
  // Common keywords to test
  const keywords = ['election', 'technology', 'cricket', 'economy', 'health'];
  const keyword = keywords[Math.floor(Math.random() * keywords.length)];
  
  const startTime = Date.now();
  const res = http.get(`${BASE_URL}/api/news/articles?keywords=${keyword}`, {
    tags: { name: 'Keyword Filtering', keyword: keyword },
  });
  const duration = Date.now() - startTime;
  responseTime.add(duration);

  const success = check(res, {
    'status is 200': (r) => r.status === 200,
    'response is JSON': (r) => {
      try {
        JSON.parse(r.body);
        return true;
      } catch (e) {
        return false;
      }
    },
    'has articles array': (r) => {
      try {
        const body = JSON.parse(r.body);
        return Array.isArray(body.articles);
      } catch (e) {
        return false;
      }
    },
  });

  if (!success) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
    try {
      const body = JSON.parse(res.body);
      const count = body.articles.length;
      articlesReturned.add(count);
      articlesFetched.add(count);
    } catch (e) {
      // Ignore parse errors
    }
  }
}

export function handleSummary(data) {
  return {
    'tests/load/results/news-aggregation-summary.json': JSON.stringify(data, null, 2),
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}

function textSummary(data, options = {}) {
  const indent = options.indent || '';
  
  let summary = '\n\n';
  summary += `${indent}Load Test Summary - News Aggregation\n`;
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
  if (data.metrics.articles_returned) {
    summary += `${indent}  Avg Articles/Request: ${data.metrics.articles_returned.values.avg.toFixed(2)}\n`;
  }
  if (data.metrics.articles_fetched) {
    summary += `${indent}  Total Articles Fetched: ${data.metrics.articles_fetched.values.count}\n`;
  }
  
  summary += '\n';
  return summary;
}
