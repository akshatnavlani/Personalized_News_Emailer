/**
 * Retry Handler Utility
 * Implements exponential backoff and circuit breaker patterns for external API calls
 */

/**
 * Exponential backoff configuration
 */
const DEFAULT_RETRY_CONFIG = {
  maxRetries: 3,
  initialDelay: 100, // ms
  maxDelay: 6400, // ms
  backoffMultiplier: 2,
  jitter: true
};

/**
 * Circuit breaker states
 */
const CircuitState = {
  CLOSED: 'CLOSED',     // Normal operation
  OPEN: 'OPEN',         // Failing, reject immediately
  HALF_OPEN: 'HALF_OPEN' // Testing if service recovered
};

/**
 * Circuit Breaker implementation
 */
class CircuitBreaker {
  constructor(options = {}) {
    this.failureThreshold = options.failureThreshold || 5;
    this.resetTimeout = options.resetTimeout || 60000; // 1 minute
    this.monitoringPeriod = options.monitoringPeriod || 10000; // 10 seconds
    
    this.state = CircuitState.CLOSED;
    this.failureCount = 0;
    this.lastFailureTime = null;
    this.nextAttemptTime = null;
  }

  /**
   * Check if request should be allowed
   */
  canAttempt() {
    if (this.state === CircuitState.CLOSED) {
      return true;
    }

    if (this.state === CircuitState.OPEN) {
      // Check if enough time has passed to try again
      if (Date.now() >= this.nextAttemptTime) {
        this.state = CircuitState.HALF_OPEN;
        return true;
      }
      return false;
    }

    // HALF_OPEN state - allow one request through
    return true;
  }

  /**
   * Record successful request
   */
  recordSuccess() {
    this.failureCount = 0;
    this.state = CircuitState.CLOSED;
    this.lastFailureTime = null;
  }

  /**
   * Record failed request
   */
  recordFailure() {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.state === CircuitState.HALF_OPEN) {
      // Failed during test, go back to OPEN
      this.state = CircuitState.OPEN;
      this.nextAttemptTime = Date.now() + this.resetTimeout;
    } else if (this.failureCount >= this.failureThreshold) {
      // Threshold exceeded, open the circuit
      this.state = CircuitState.OPEN;
      this.nextAttemptTime = Date.now() + this.resetTimeout;
    }
  }

  /**
   * Get current circuit state
   */
  getState() {
    return this.state;
  }

  /**
   * Reset circuit breaker
   */
  reset() {
    this.state = CircuitState.CLOSED;
    this.failureCount = 0;
    this.lastFailureTime = null;
    this.nextAttemptTime = null;
  }
}

/**
 * Calculate delay with exponential backoff
 * @param {number} attempt - Current retry attempt (0-based)
 * @param {Object} config - Retry configuration
 * @returns {number} Delay in milliseconds
 */
function calculateBackoffDelay(attempt, config = DEFAULT_RETRY_CONFIG) {
  const { initialDelay, maxDelay, backoffMultiplier, jitter } = config;
  
  // Calculate exponential delay: initialDelay * (multiplier ^ attempt)
  let delay = initialDelay * Math.pow(backoffMultiplier, attempt);
  
  // Cap at max delay
  delay = Math.min(delay, maxDelay);
  
  // Add jitter to prevent thundering herd
  if (jitter) {
    const jitterAmount = delay * 0.3; // ±30% jitter
    delay = delay + (Math.random() * 2 - 1) * jitterAmount;
  }
  
  return Math.floor(delay);
}

/**
 * Sleep utility
 * @param {number} ms - Milliseconds to sleep
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry a function with exponential backoff
 * @param {Function} fn - Async function to retry
 * @param {Object} options - Retry options
 * @param {string} options.operationName - Name for logging
 * @param {Object} options.retryConfig - Retry configuration
 * @param {Function} options.shouldRetry - Function to determine if error is retryable
 * @param {Function} options.onRetry - Callback on retry attempt
 * @returns {Promise<any>} Result of successful execution
 */
async function retryWithBackoff(fn, options = {}) {
  const {
    operationName = 'operation',
    retryConfig = DEFAULT_RETRY_CONFIG,
    shouldRetry = () => true,
    onRetry = null
  } = options;

  const { maxRetries } = retryConfig;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await fn();
      
      if (attempt > 0) {
        console.log(`✅ ${operationName} succeeded after ${attempt} retries`);
      }
      
      return result;
    } catch (error) {
      // Check if we should retry
      if (attempt === maxRetries || !shouldRetry(error)) {
        // If this is the last attempt, wrap error with context
        if (attempt === maxRetries) {
          throw new Error(
            `${operationName} failed after ${maxRetries + 1} attempts`
          );
        }
        throw error;
      }

      // Calculate delay
      const delay = calculateBackoffDelay(attempt, retryConfig);
      
      console.warn(
        `⚠️  ${operationName} failed (attempt ${attempt + 1}/${maxRetries + 1}): ${error.message}`
      );
      console.log(`⏳ Retrying in ${delay}ms...`);

      // Call retry callback if provided
      if (onRetry) {
        onRetry(attempt, delay, error);
      }

      // Wait before retrying
      await sleep(delay);
    }
  }
}

/**
 * Wrap a function with circuit breaker
 * @param {Function} fn - Function to wrap
 * @param {CircuitBreaker} circuitBreaker - Circuit breaker instance
 * @param {string} operationName - Operation name for logging
 * @returns {Function} Wrapped function
 */
function withCircuitBreaker(fn, circuitBreaker, operationName = 'operation') {
  return async (...args) => {
    // Check if circuit is open
    if (!circuitBreaker.canAttempt()) {
      const error = new Error(
        `Circuit breaker is OPEN for ${operationName}. Service may be down.`
      );
      error.code = 'CIRCUIT_OPEN';
      throw error;
    }

    try {
      const result = await fn(...args);
      circuitBreaker.recordSuccess();
      return result;
    } catch (error) {
      circuitBreaker.recordFailure();
      throw error;
    }
  };
}

/**
 * Check if error is retryable
 * @param {Error} error - Error to check
 * @returns {boolean} True if retryable
 */
function isRetryableError(error) {
  // Network errors
  if (error.code === 'ECONNRESET' || 
      error.code === 'ETIMEDOUT' ||
      error.code === 'ECONNREFUSED' ||
      error.code === 'ENOTFOUND') {
    return true;
  }

  // HTTP 5xx errors (server errors)
  if (error.response && error.response.status >= 500) {
    return true;
  }

  // HTTP 429 (Too Many Requests) with Retry-After
  if (error.response && error.response.status === 429) {
    return true;
  }

  // Timeout errors
  if (error.message && error.message.toLowerCase().includes('timeout')) {
    return true;
  }

  // Timeout errors by phrase "timed out"
  if (error.message && error.message.toLowerCase().includes('timed out')) {
    return true;
  }

  // Circuit breaker not open
  if (error.code === 'CIRCUIT_OPEN') {
    return false;
  }

  // Default: don't retry
  return false;
}

/**
 * Create a timeout wrapper for promises
 * @param {Promise} promise - Promise to wrap
 * @param {number} timeoutMs - Timeout in milliseconds
 * @param {string} operationName - Operation name for error message
 * @returns {Promise} Promise that rejects on timeout
 */
function withTimeout(promise, timeoutMs, operationName = 'operation') {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => {
        reject(new Error(`${operationName} timed out after ${timeoutMs}ms`));
      }, timeoutMs);
    })
  ]);
}

module.exports = {
  CircuitBreaker,
  CircuitState,
  retryWithBackoff,
  withCircuitBreaker,
  calculateBackoffDelay,
  isRetryableError,
  withTimeout,
  sleep,
  DEFAULT_RETRY_CONFIG
};
