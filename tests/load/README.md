# Load Testing Suite

This directory contains k6 load tests for the Personalized News Emailer system.

## Test Files

### 1. monitoring-endpoints.js
Tests all 13 monitoring and availability API endpoints under load:
- Health checks (basic and detailed)
- Metrics and uptime endpoints
- Performance monitoring
- Downtime history
- Availability tracking (current, daily, monthly, summary)
- SLA compliance
- Downtime reports

**Thresholds:**
- 95% of requests < 500ms
- 99% of requests < 1000ms
- Error rate < 5%
- Average availability > 99.5%

### 2. news-aggregation.js
Tests news article fetching and filtering under load:
- Fetch all articles
- Category-based filtering
- Keyword-based filtering

**Thresholds:**
- 95% of requests < 2000ms (RSS fetching is slower)
- 99% of requests < 3000ms
- Error rate < 5%
- Average > 5 articles per request

### 3. user-preferences.js
Tests user preference CRUD operations under load:
- Get user preferences
- Save new preferences
- Update existing preferences

**Thresholds:**
- 95% of requests < 1000ms
- 99% of requests < 2000ms
- Error rate < 5%

## Load Profile

All tests simulate **1.5x user capacity** (150 virtual users) with the following stages:
1. **Ramp up** (1 min): 0 → 50 VUs
2. **Ramp up** (2 min): 50 → 150 VUs
3. **Sustained load** (3 min): 150 VUs
4. **Ramp down** (1 min): 150 → 0 VUs

**Total duration:** 7 minutes per test

## Prerequisites

1. Install k6:
   ```bash
   # Already installed as dev dependency
   cd tests
   npm install
   ```

2. Start the backend server:
   ```bash
   cd src/backend
   npm run dev
   ```

## Running Tests

Run individual test files:

```bash
# From project root
k6 run tests/load/monitoring-endpoints.js
k6 run tests/load/news-aggregation.js
k6 run tests/load/user-preferences.js
```

Or with custom base URL:

```bash
k6 run -e BASE_URL=https://your-api.com tests/load/monitoring-endpoints.js
```

## Test Results

Results are saved to `tests/load/results/` as JSON files:
- `monitoring-endpoints-summary.json`
- `news-aggregation-summary.json`
- `user-preferences-summary.json`

Console output includes:
- Test duration and virtual users
- Total iterations
- HTTP request metrics (count, failure rate, duration percentiles)
- Custom metrics (error rate, availability, articles fetched, etc.)

## Interpreting Results

### Success Criteria
✅ **HTTP Metrics:**
- `http_req_failed` < 5% (less than 5% of requests failed)
- `http_req_duration (p95)` meets threshold (see individual test thresholds)
- `http_req_duration (p99)` meets threshold

✅ **Custom Metrics:**
- Error rate < 5%
- Availability > 99.5% (monitoring endpoints)
- Articles returned > 5 avg (news aggregation)

### Common Issues

1. **High failure rate:**
   - Check if backend is running
   - Verify BASE_URL is correct
   - Check backend logs for errors

2. **Slow response times:**
   - RSS feeds may be slow or unavailable
   - Database operations may be inefficient
   - Concurrent user limit may be reached

3. **Low article count:**
   - RSS feeds may have fewer articles available
   - Keyword filtering may be too restrictive
   - Check ArticleCache TTL settings

## Example Output

```
Load Test Summary - Monitoring Endpoints
==================================================

Test Duration: 420.12s
Virtual Users: 150
Iterations: 12,542

HTTP Performance:
  Requests: 150,504
  Failed: 0.0012 (0.12%)
  Duration (avg): 245.32ms
  Duration (p95): 456.78ms
  Duration (p99): 823.45ms

Custom Metrics:
  Error Rate: 0.12%
  Avg Availability: 99.87%
```

## Cleanup

After testing, clean up load test users from Firebase:

```bash
# Load test users are prefixed with "load-test-user-"
# Delete them manually from Firebase Console or via Admin SDK script
```

## Notes

- Tests create temporary user data (user-preferences.js)
- ArticleCache is shared across all VUs
- Monitoring metrics accumulate during tests
- Use `/api/monitoring/reset` endpoint to reset metrics between test runs (dev only)
