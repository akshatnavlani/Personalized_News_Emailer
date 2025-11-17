/**
 * Load Test for User Preferences Endpoints
 * Tests preference updates and retrieval under load
 * Simulates 1.5x user capacity (150 VUs) for 5 minutes
 * 
 * Run: k6 run tests/load/user-preferences.js
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const responseTime = new Trend('response_time');
const getPreferencesTime = new Trend('get_preferences_time');
const savePreferencesTime = new Trend('save_preferences_time');

// Test configuration
export const options = {
  stages: [
    { duration: '1m', target: 50 },   // Ramp up to 50 VUs
    { duration: '2m', target: 150 },  // Ramp up to 150 VUs (1.5x capacity)
    { duration: '3m', target: 150 },  // Stay at 150 VUs
    { duration: '1m', target: 0 },    // Ramp down to 0 VUs
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000', 'p(99)<2000'], // 95% < 1s, 99% < 2s
    http_req_failed: ['rate<0.05'],                   // Error rate < 5%
    errors: ['rate<0.05'],                            // Custom error rate < 5%
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

// Available categories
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

// Sample keywords
const KEYWORDS = [
  'election', 'technology', 'cricket', 'economy', 'health',
  'education', 'science', 'environment', 'politics', 'sports',
  'business', 'finance', 'entertainment', 'culture', 'travel'
];

export default function () {
  // Generate a unique user ID for this virtual user
  const userId = `load-test-user-${__VU}-${__ITER}`;
  
  // Test 1: Get user preferences (may not exist initially)
  testGetPreferences(userId);
  sleep(1);
  
  // Test 2: Save user preferences
  testSavePreferences(userId);
  sleep(1);
  
  // Test 3: Get preferences again (should exist now)
  testGetPreferences(userId);
  sleep(1);
  
  // Test 4: Update preferences
  testUpdatePreferences(userId);
  sleep(1);
}

function testGetPreferences(userId) {
  const startTime = Date.now();
  const res = http.get(`${BASE_URL}/api/user/preferences/${userId}`, {
    tags: { name: 'Get Preferences' },
  });
  const duration = Date.now() - startTime;
  responseTime.add(duration);
  getPreferencesTime.add(duration);

  // Accept both 200 (found) and 404 (not found) as valid responses
  const success = check(res, {
    'status is 200 or 404': (r) => r.status === 200 || r.status === 404,
    'response is JSON': (r) => {
      try {
        JSON.parse(r.body);
        return true;
      } catch (e) {
        return false;
      }
    },
  });

  if (!success) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
}

function testSavePreferences(userId) {
  // Generate random preferences
  const numCategories = Math.floor(Math.random() * 5) + 3; // 3-7 categories
  const categories = [];
  const shuffled = [...CATEGORIES].sort(() => 0.5 - Math.random());
  for (let i = 0; i < numCategories; i++) {
    categories.push(shuffled[i]);
  }
  
  const numKeywords = Math.floor(Math.random() * 8) + 2; // 2-9 keywords
  const keywords = [];
  const shuffledKeywords = [...KEYWORDS].sort(() => 0.5 - Math.random());
  for (let i = 0; i < numKeywords; i++) {
    keywords.push(shuffledKeywords[i]);
  }
  
  const preferences = {
    categories: categories,
    keywords: keywords,
    deliveryTime: `${String(Math.floor(Math.random() * 24)).padStart(2, '0')}:00`,
    emailEnabled: Math.random() > 0.5,
  };

  const startTime = Date.now();
  const res = http.post(
    `${BASE_URL}/api/user/preferences/${userId}`,
    JSON.stringify(preferences),
    {
      headers: { 'Content-Type': 'application/json' },
      tags: { name: 'Save Preferences' },
    }
  );
  const duration = Date.now() - startTime;
  responseTime.add(duration);
  savePreferencesTime.add(duration);

  const success = check(res, {
    'status is 200 or 201': (r) => r.status === 200 || r.status === 201,
    'response is JSON': (r) => {
      try {
        JSON.parse(r.body);
        return true;
      } catch (e) {
        return false;
      }
    },
  });

  if (!success) {
    errorRate.add(1);
    console.log(`Error saving preferences for ${userId}: ${res.status} - ${res.body}`);
  } else {
    errorRate.add(0);
  }
}

function testUpdatePreferences(userId) {
  // Get current preferences first
  const getRes = http.get(`${BASE_URL}/api/user/preferences/${userId}`, {
    tags: { name: 'Get Preferences for Update' },
  });
  
  if (getRes.status !== 200) {
    // Skip update if preferences don't exist
    return;
  }
  
  let preferences;
  try {
    const body = JSON.parse(getRes.body);
    preferences = body.preferences || body;
  } catch (e) {
    return;
  }
  
  // Modify preferences
  if (preferences.categories && preferences.categories.length > 0) {
    // Add or remove a category
    if (Math.random() > 0.5) {
      const newCategory = CATEGORIES.find(c => !preferences.categories.includes(c));
      if (newCategory) {
        preferences.categories.push(newCategory);
      }
    } else if (preferences.categories.length > 1) {
      preferences.categories.pop();
    }
  }
  
  if (preferences.keywords && preferences.keywords.length > 0) {
    // Add or remove a keyword
    if (Math.random() > 0.5) {
      const newKeyword = KEYWORDS.find(k => !preferences.keywords.includes(k));
      if (newKeyword) {
        preferences.keywords.push(newKeyword);
      }
    } else if (preferences.keywords.length > 1) {
      preferences.keywords.pop();
    }
  }

  const startTime = Date.now();
  const res = http.post(
    `${BASE_URL}/api/user/preferences/${userId}`,
    JSON.stringify(preferences),
    {
      headers: { 'Content-Type': 'application/json' },
      tags: { name: 'Update Preferences' },
    }
  );
  const duration = Date.now() - startTime;
  responseTime.add(duration);
  savePreferencesTime.add(duration);

  const success = check(res, {
    'status is 200 or 201': (r) => r.status === 200 || r.status === 201,
    'response is JSON': (r) => {
      try {
        JSON.parse(r.body);
        return true;
      } catch (e) {
        return false;
      }
    },
  });

  if (!success) {
    errorRate.add(1);
  } else {
    errorRate.add(0);
  }
}

export function handleSummary(data) {
  return {
    'tests/load/results/user-preferences-summary.json': JSON.stringify(data, null, 2),
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}

function textSummary(data, options = {}) {
  const indent = options.indent || '';
  
  let summary = '\n\n';
  summary += `${indent}Load Test Summary - User Preferences\n`;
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
  if (data.metrics.get_preferences_time) {
    summary += `${indent}  Get Preferences (avg): ${data.metrics.get_preferences_time.values.avg.toFixed(2)}ms\n`;
  }
  if (data.metrics.save_preferences_time) {
    summary += `${indent}  Save Preferences (avg): ${data.metrics.save_preferences_time.values.avg.toFixed(2)}ms\n`;
  }
  
  summary += '\n';
  return summary;
}
