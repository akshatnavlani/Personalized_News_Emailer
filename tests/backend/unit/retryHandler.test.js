/**
 * Retry Handler Tests
 * Tests for exponential backoff and circuit breaker patterns
 */

const {
  CircuitBreaker,
  CircuitState,
  retryWithBackoff,
  withCircuitBreaker,
  calculateBackoffDelay,
  isRetryableError,
  withTimeout,
  sleep
} = require('../../../src/backend/src/utils/retryHandler');

describe('Retry Handler', () => {
  describe('calculateBackoffDelay', () => {
    it('should calculate exponential backoff correctly', () => {
      const config = {
        initialDelay: 100,
        maxDelay: 6400,
        backoffMultiplier: 2,
        jitter: false
      };

      expect(calculateBackoffDelay(0, config)).toBe(100); // 100 * 2^0
      expect(calculateBackoffDelay(1, config)).toBe(200); // 100 * 2^1
      expect(calculateBackoffDelay(2, config)).toBe(400); // 100 * 2^2
      expect(calculateBackoffDelay(3, config)).toBe(800); // 100 * 2^3
    });

    it('should cap delay at maxDelay', () => {
      const config = {
        initialDelay: 100,
        maxDelay: 500,
        backoffMultiplier: 2,
        jitter: false
      };

      expect(calculateBackoffDelay(10, config)).toBe(500); // Capped at max
    });

    it('should apply jitter when enabled', () => {
      const config = {
        initialDelay: 100,
        maxDelay: 6400,
        backoffMultiplier: 2,
        jitter: true
      };

      const delay1 = calculateBackoffDelay(2, config);
      const delay2 = calculateBackoffDelay(2, config);

      // With jitter, delays should vary
      expect(delay1).toBeGreaterThanOrEqual(280); // 400 - 30%
      expect(delay1).toBeLessThanOrEqual(520); // 400 + 30%
      
      // Multiple calls should give different results
      const delays = [delay1, delay2, 
        calculateBackoffDelay(2, config),
        calculateBackoffDelay(2, config)
      ];
      
      // At least some should be different (very high probability)
      const unique = new Set(delays);
      expect(unique.size).toBeGreaterThan(1);
    });
  });

  describe('sleep', () => {
    it('should sleep for specified duration', async () => {
      const start = Date.now();
      await sleep(100);
      const duration = Date.now() - start;

      expect(duration).toBeGreaterThanOrEqual(95);
      expect(duration).toBeLessThan(150);
    });
  });

  describe('isRetryableError', () => {
    it('should identify network errors as retryable', () => {
      const errors = [
        { code: 'ECONNRESET' },
        { code: 'ETIMEDOUT' },
        { code: 'ECONNREFUSED' },
        { code: 'ENOTFOUND' }
      ];

      errors.forEach(error => {
        expect(isRetryableError(error)).toBe(true);
      });
    });

    it('should identify 5xx errors as retryable', () => {
      const error = { response: { status: 500 } };
      expect(isRetryableError(error)).toBe(true);

      const error503 = { response: { status: 503 } };
      expect(isRetryableError(error503)).toBe(true);
    });

    it('should identify 429 errors as retryable', () => {
      const error = { response: { status: 429 } };
      expect(isRetryableError(error)).toBe(true);
    });

    it('should identify timeout errors as retryable', () => {
      const error = { message: 'Operation timed out' };
      expect(isRetryableError(error)).toBe(true);
    });

    it('should not retry circuit breaker open errors', () => {
      const error = { code: 'CIRCUIT_OPEN' };
      expect(isRetryableError(error)).toBe(false);
    });

    it('should not retry 4xx client errors', () => {
      const error = { response: { status: 400 } };
      expect(isRetryableError(error)).toBe(false);

      const error404 = { response: { status: 404 } };
      expect(isRetryableError(error404)).toBe(false);
    });
  });

  describe('withTimeout', () => {
    it('should resolve if promise completes within timeout', async () => {
      const promise = new Promise(resolve => {
        setTimeout(() => resolve('success'), 50);
      });

      const result = await withTimeout(promise, 200, 'test operation');
      expect(result).toBe('success');
    });

    it('should reject if promise exceeds timeout', async () => {
      const promise = new Promise(resolve => {
        setTimeout(() => resolve('success'), 200);
      });

      await expect(
        withTimeout(promise, 50, 'test operation')
      ).rejects.toThrow('test operation timed out after 50ms');
    });
  });

  describe('retryWithBackoff', () => {
    it('should succeed on first attempt', async () => {
      const fn = jest.fn().mockResolvedValue('success');

      const result = await retryWithBackoff(fn, {
        operationName: 'test',
        retryConfig: { maxRetries: 3, initialDelay: 10 }
      });

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should retry on failure and succeed', async () => {
      const fn = jest.fn()
        .mockRejectedValueOnce(new Error('fail 1'))
        .mockRejectedValueOnce(new Error('fail 2'))
        .mockResolvedValue('success');

      const result = await retryWithBackoff(fn, {
        operationName: 'test',
        retryConfig: { maxRetries: 3, initialDelay: 10, jitter: false }
      });

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(3);
    }, 10000);

    it('should throw after max retries exhausted', async () => {
      const fn = jest.fn().mockRejectedValue(new Error('persistent failure'));

      await expect(
        retryWithBackoff(fn, {
          operationName: 'test',
          retryConfig: { maxRetries: 2, initialDelay: 10 }
        })
      ).rejects.toThrow('test failed after 3 attempts');

      expect(fn).toHaveBeenCalledTimes(3);
    }, 10000);

    it('should not retry if shouldRetry returns false', async () => {
      const fn = jest.fn().mockRejectedValue(new Error('non-retryable'));

      await expect(
        retryWithBackoff(fn, {
          operationName: 'test',
          retryConfig: { maxRetries: 3 },
          shouldRetry: () => false
        })
      ).rejects.toThrow('non-retryable');

      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should call onRetry callback', async () => {
      const fn = jest.fn()
        .mockRejectedValueOnce(new Error('fail'))
        .mockResolvedValue('success');

      const onRetry = jest.fn();

      await retryWithBackoff(fn, {
        operationName: 'test',
        retryConfig: { maxRetries: 2, initialDelay: 10 },
        onRetry
      });

      expect(onRetry).toHaveBeenCalledTimes(1);
      expect(onRetry).toHaveBeenCalledWith(0, expect.any(Number), expect.any(Error));
    }, 10000);
  });

  describe('CircuitBreaker', () => {
    let circuitBreaker;

    beforeEach(() => {
      circuitBreaker = new CircuitBreaker({
        failureThreshold: 3,
        resetTimeout: 1000,
        monitoringPeriod: 500
      });
    });

    it('should start in CLOSED state', () => {
      expect(circuitBreaker.getState()).toBe(CircuitState.CLOSED);
      expect(circuitBreaker.canAttempt()).toBe(true);
    });

    it('should record successes', () => {
      circuitBreaker.recordSuccess();
      expect(circuitBreaker.getState()).toBe(CircuitState.CLOSED);
      expect(circuitBreaker.failureCount).toBe(0);
    });

    it('should record failures', () => {
      circuitBreaker.recordFailure();
      expect(circuitBreaker.failureCount).toBe(1);
      expect(circuitBreaker.getState()).toBe(CircuitState.CLOSED);
    });

    it('should open circuit after threshold exceeded', () => {
      // Record failures up to threshold
      circuitBreaker.recordFailure();
      circuitBreaker.recordFailure();
      circuitBreaker.recordFailure();

      expect(circuitBreaker.getState()).toBe(CircuitState.OPEN);
      expect(circuitBreaker.canAttempt()).toBe(false);
    });

    it('should transition to HALF_OPEN after reset timeout', async () => {
      // Open the circuit
      for (let i = 0; i < 3; i++) {
        circuitBreaker.recordFailure();
      }
      
      expect(circuitBreaker.getState()).toBe(CircuitState.OPEN);

      // Wait for reset timeout
      await sleep(1100);

      // Should allow one attempt
      expect(circuitBreaker.canAttempt()).toBe(true);
      expect(circuitBreaker.getState()).toBe(CircuitState.HALF_OPEN);
    });

    it('should close circuit on success in HALF_OPEN state', async () => {
      // Open the circuit
      for (let i = 0; i < 3; i++) {
        circuitBreaker.recordFailure();
      }

      // Wait for reset
      await sleep(1100);
      circuitBreaker.canAttempt(); // Transition to HALF_OPEN

      // Record success
      circuitBreaker.recordSuccess();
      expect(circuitBreaker.getState()).toBe(CircuitState.CLOSED);
      expect(circuitBreaker.failureCount).toBe(0);
    });

    it('should reopen circuit on failure in HALF_OPEN state', async () => {
      // Open the circuit
      for (let i = 0; i < 3; i++) {
        circuitBreaker.recordFailure();
      }

      // Wait for reset
      await sleep(1100);
      circuitBreaker.canAttempt(); // Transition to HALF_OPEN

      // Record failure
      circuitBreaker.recordFailure();
      expect(circuitBreaker.getState()).toBe(CircuitState.OPEN);
    });

    it('should reset circuit state', () => {
      circuitBreaker.recordFailure();
      circuitBreaker.recordFailure();

      circuitBreaker.reset();

      expect(circuitBreaker.getState()).toBe(CircuitState.CLOSED);
      expect(circuitBreaker.failureCount).toBe(0);
      expect(circuitBreaker.lastFailureTime).toBeNull();
    });
  });

  describe('withCircuitBreaker', () => {
    it('should execute function when circuit is closed', async () => {
      const circuitBreaker = new CircuitBreaker();
      const fn = jest.fn().mockResolvedValue('success');
      const wrapped = withCircuitBreaker(fn, circuitBreaker, 'test');

      const result = await wrapped();
      expect(result).toBe('success');
      expect(circuitBreaker.getState()).toBe(CircuitState.CLOSED);
    });

    it('should record success on successful execution', async () => {
      const circuitBreaker = new CircuitBreaker();
      const fn = jest.fn().mockResolvedValue('success');
      const wrapped = withCircuitBreaker(fn, circuitBreaker, 'test');

      await wrapped();
      expect(circuitBreaker.failureCount).toBe(0);
    });

    it('should record failure on error', async () => {
      const circuitBreaker = new CircuitBreaker();
      const fn = jest.fn().mockRejectedValue(new Error('fail'));
      const wrapped = withCircuitBreaker(fn, circuitBreaker, 'test');

      await expect(wrapped()).rejects.toThrow('fail');
      expect(circuitBreaker.failureCount).toBe(1);
    });

    it('should throw CIRCUIT_OPEN error when circuit is open', async () => {
      const circuitBreaker = new CircuitBreaker({ failureThreshold: 2 });
      const fn = jest.fn().mockRejectedValue(new Error('fail'));
      const wrapped = withCircuitBreaker(fn, circuitBreaker, 'test');

      // Fail twice to open circuit
      await expect(wrapped()).rejects.toThrow('fail');
      await expect(wrapped()).rejects.toThrow('fail');

      // Circuit should be open now
      await expect(wrapped()).rejects.toThrow('Circuit breaker is OPEN');
    });
  });
});
