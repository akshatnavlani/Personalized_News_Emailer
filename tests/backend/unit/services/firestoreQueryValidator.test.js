/**
 * Unit Tests for Firestore Query Validator Service
 * 
 * Tests NoSQL injection prevention including:
 * - Query validation
 * - Collection name validation
 * - Field path validation
 * - Operator validation
 * - Value sanitization
 * - Query complexity limits
 * 
 * SM-19 Checkpoint 3: NoSQL Injection Protection
 */

const {
  firestoreQueryValidator,
  FirestoreQueryValidator,
  ALLOWED_OPERATORS,
  ALLOWED_COLLECTIONS
} = require('../../../../src/backend/src/services/firestoreQueryValidator');

describe('FirestoreQueryValidator', () => {
  beforeEach(() => {
    firestoreQueryValidator.resetStats();
  });

  describe('validateQuery', () => {
    it('should validate a simple valid query', () => {
      const query = {
        collection: 'users',
        constraints: [
          { field: 'email', operator: '==', value: 'test@example.com' }
        ]
      };

      const result = firestoreQueryValidator.validateQuery(query);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.sanitized).toBeTruthy();
    });

    it('should reject invalid query format', () => {
      const result = firestoreQueryValidator.validateQuery(null);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Query must be an object');
    });

    it('should reject query with invalid collection', () => {
      const query = {
        collection: 'invalid_collection',
        constraints: []
      };

      const result = firestoreQueryValidator.validateQuery(query);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('not allowed'))).toBe(true);
    });

    it('should reject query with too many constraints', () => {
      const query = {
        collection: 'users',
        constraints: Array(15).fill({ field: 'email', operator: '==', value: 'test' })
      };

      const result = firestoreQueryValidator.validateQuery(query);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('Too many'))).toBe(true);
    });

    it('should track validation statistics', () => {
      firestoreQueryValidator.validateQuery({ collection: 'users', constraints: [] });
      firestoreQueryValidator.validateQuery(null);

      const stats = firestoreQueryValidator.getStats();

      expect(stats.totalValidations).toBe(2);
      expect(stats.rejectedQueries).toBe(1);
    });
  });

  describe('validateCollectionName', () => {
    it('should accept valid collection names', () => {
      for (const collection of ALLOWED_COLLECTIONS) {
        const result = firestoreQueryValidator.validateCollectionName(collection);
        expect(result.isValid).toBe(true);
      }
    });

    it('should reject null or undefined collection', () => {
      const result = firestoreQueryValidator.validateCollectionName(null);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Collection name must be a non-empty string');
    });

    it('should reject collection with invalid characters', () => {
      const result = firestoreQueryValidator.validateCollectionName('users@#$');

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('invalid characters'))).toBe(true);
    });

    it('should reject collection name that is too long', () => {
      const longName = 'a'.repeat(150);
      const result = firestoreQueryValidator.validateCollectionName(longName);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('too long'))).toBe(true);
    });

    it('should reject unauthorized collection', () => {
      const result = firestoreQueryValidator.validateCollectionName('admin_secrets');

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('not allowed'))).toBe(true);
    });
  });

  describe('validateConstraints', () => {
    it('should validate array of valid constraints', () => {
      const constraints = [
        { field: 'email', operator: '==', value: 'test@example.com' },
        { field: 'age', operator: '>', value: 18 }
      ];

      const result = firestoreQueryValidator.validateConstraints(constraints);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject constraint with invalid format', () => {
      const constraints = ['not an object'];

      const result = firestoreQueryValidator.validateConstraints(constraints);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('must be an object'))).toBe(true);
    });

    it('should reject constraint with invalid field', () => {
      const constraints = [
        { field: '__proto__', operator: '==', value: 'test' }
      ];

      const result = firestoreQueryValidator.validateConstraints(constraints);

      expect(result.isValid).toBe(false);
    });

    it('should reject constraint with invalid operator', () => {
      const constraints = [
        { field: 'email', operator: '$ne', value: 'test' }
      ];

      const result = firestoreQueryValidator.validateConstraints(constraints);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('Invalid operator'))).toBe(true);
    });
  });

  describe('validateFieldPath', () => {
    it('should accept simple field names', () => {
      const result = firestoreQueryValidator.validateFieldPath('email');

      expect(result.isValid).toBe(true);
    });

    it('should accept nested field paths', () => {
      const result = firestoreQueryValidator.validateFieldPath('user.profile.name');

      expect(result.isValid).toBe(true);
    });

    it('should reject field path that is too deep', () => {
      const deepPath = 'a.b.c.d.e.f.g';
      const result = firestoreQueryValidator.validateFieldPath(deepPath);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('too deep'))).toBe(true);
    });

    it('should reject dangerous field patterns - password', () => {
      const result = firestoreQueryValidator.validateFieldPath('password');

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('dangerous pattern'))).toBe(true);
    });

    it('should reject dangerous field patterns - token', () => {
      const result = firestoreQueryValidator.validateFieldPath('authToken');

      expect(result.isValid).toBe(false);
    });

    it('should reject dangerous field patterns - double underscore', () => {
      const result = firestoreQueryValidator.validateFieldPath('__proto__');

      expect(result.isValid).toBe(false);
    });

    it('should reject path traversal attempts', () => {
      const result = firestoreQueryValidator.validateFieldPath('user/../admin');

      expect(result.isValid).toBe(false);
    });

    it('should reject field with invalid characters', () => {
      const result = firestoreQueryValidator.validateFieldPath('email$injection');

      expect(result.isValid).toBe(false);
    });

    it('should reject field starting with number', () => {
      const result = firestoreQueryValidator.validateFieldPath('123field');

      expect(result.isValid).toBe(false);
    });
  });

  describe('validateOperator', () => {
    it('should accept all allowed operators', () => {
      for (const operator of ALLOWED_OPERATORS) {
        const result = firestoreQueryValidator.validateOperator(operator);
        expect(result.isValid).toBe(true);
      }
    });

    it('should reject null or undefined operator', () => {
      const result = firestoreQueryValidator.validateOperator(null);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Operator must be a non-empty string');
    });

    it('should reject invalid operator - $ne', () => {
      const result = firestoreQueryValidator.validateOperator('$ne');

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('Invalid operator'))).toBe(true);
    });

    it('should reject invalid operator - $where', () => {
      const result = firestoreQueryValidator.validateOperator('$where');

      expect(result.isValid).toBe(false);
    });

    it('should reject operator with injection attempt', () => {
      const result = firestoreQueryValidator.validateOperator('== OR 1=1');

      expect(result.isValid).toBe(false);
    });
  });

  describe('validateValue', () => {
    it('should accept string values', () => {
      const result = firestoreQueryValidator.validateValue('test@example.com', '==');

      expect(result.isValid).toBe(true);
    });

    it('should accept number values', () => {
      const result = firestoreQueryValidator.validateValue(42, '>');

      expect(result.isValid).toBe(true);
    });

    it('should accept boolean values', () => {
      const result = firestoreQueryValidator.validateValue(true, '==');

      expect(result.isValid).toBe(true);
    });

    it('should accept null values', () => {
      const result = firestoreQueryValidator.validateValue(null, '==');

      expect(result.isValid).toBe(true);
    });

    it('should reject undefined values', () => {
      const result = firestoreQueryValidator.validateValue(undefined, '==');

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Query value cannot be undefined');
    });

    it('should validate array for "in" operator', () => {
      const result = firestoreQueryValidator.validateValue(['a', 'b', 'c'], 'in');

      expect(result.isValid).toBe(true);
    });

    it('should reject non-array for "in" operator', () => {
      const result = firestoreQueryValidator.validateValue('not-array', 'in');

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('must be an array'))).toBe(true);
    });

    it('should reject empty array for "in" operator', () => {
      const result = firestoreQueryValidator.validateValue([], 'in');

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('cannot be empty'))).toBe(true);
    });

    it('should reject array that is too large for "in" operator', () => {
      const largeArray = Array(50).fill('value');
      const result = firestoreQueryValidator.validateValue(largeArray, 'in');

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('too large'))).toBe(true);
    });

    it('should reject object with dangerous $ prefix', () => {
      const result = firestoreQueryValidator.validateValue({ $where: 'malicious' }, '==');

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('dangerous keys'))).toBe(true);
    });

    it('should reject object with dangerous __ prefix', () => {
      const result = firestoreQueryValidator.validateValue({ __internal__: 'injection' }, '==');

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('dangerous keys'))).toBe(true);
    });
  });

  describe('validateQueryOptions', () => {
    it('should validate valid limit', () => {
      const result = firestoreQueryValidator.validateQueryOptions({ limit: 10 });

      expect(result.isValid).toBe(true);
    });

    it('should reject negative limit', () => {
      const result = firestoreQueryValidator.validateQueryOptions({ limit: -5 });

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('positive integer'))).toBe(true);
    });

    it('should reject limit that is too large', () => {
      const result = firestoreQueryValidator.validateQueryOptions({ limit: 5000 });

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('too large'))).toBe(true);
    });

    it('should validate orderBy with field and direction', () => {
      const result = firestoreQueryValidator.validateQueryOptions({
        orderBy: [{ field: 'createdAt', direction: 'desc' }]
      });

      expect(result.isValid).toBe(true);
    });

    it('should reject invalid orderBy direction', () => {
      const result = firestoreQueryValidator.validateQueryOptions({
        orderBy: [{ field: 'createdAt', direction: 'invalid' }]
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('Invalid orderBy direction'))).toBe(true);
    });

    it('should reject orderBy with dangerous field', () => {
      const result = firestoreQueryValidator.validateQueryOptions({
        orderBy: [{ field: '__proto__', direction: 'asc' }]
      });

      expect(result.isValid).toBe(false);
    });

    it('should validate cursor options', () => {
      const result = firestoreQueryValidator.validateQueryOptions({
        startAt: ['value1', 'value2']
      });

      expect(result.isValid).toBe(true);
    });

    it('should reject non-array cursor', () => {
      const result = firestoreQueryValidator.validateQueryOptions({
        startAfter: 'not-an-array'
      });

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('must be an array'))).toBe(true);
    });
  });

  describe('Query Sanitization', () => {
    it('should sanitize string values by trimming', () => {
      const query = {
        collection: 'users',
        constraints: [
          { field: 'email', operator: '==', value: '  test@example.com  ' }
        ]
      };

      const result = firestoreQueryValidator.validateQuery(query);

      expect(result.isValid).toBe(true);
      expect(result.sanitized.constraints[0].value).toBe('test@example.com');
    });

    it('should sanitize limit by clamping', () => {
      const query = {
        collection: 'users',
        constraints: [],
        options: { limit: 100 }
      };

      const result = firestoreQueryValidator.validateQuery(query);

      expect(result.isValid).toBe(true);
      expect(result.sanitized.options.limit).toBe(100);
    });

    it('should remove dangerous keys from object values', () => {
      const validator = new FirestoreQueryValidator();
      const sanitized = validator._sanitizeValue({
        name: 'test',
        $injection: 'bad',
        __internal__: 'bad'
      });

      expect(sanitized).toEqual({ name: 'test' });
      expect(sanitized.$injection).toBeUndefined();
      expect(sanitized.__internal__).toBeUndefined();
    });
  });

  describe('Statistics', () => {
    it('should track total validations', () => {
      firestoreQueryValidator.validateQuery({ collection: 'users', constraints: [] });
      firestoreQueryValidator.validateQuery({ collection: 'preferences', constraints: [] });

      const stats = firestoreQueryValidator.getStats();

      expect(stats.totalValidations).toBe(2);
    });

    it('should track rejected queries', () => {
      firestoreQueryValidator.validateQuery(null);
      firestoreQueryValidator.validateQuery({ collection: 'invalid' });

      const stats = firestoreQueryValidator.getStats();

      expect(stats.rejectedQueries).toBe(2);
    });

    it('should calculate acceptance rate', () => {
      firestoreQueryValidator.validateQuery({ collection: 'users', constraints: [] });
      firestoreQueryValidator.validateQuery(null);

      const stats = firestoreQueryValidator.getStats();

      expect(stats.acceptanceRate).toBe('50.00%');
    });

    it('should record rejection reasons', () => {
      firestoreQueryValidator.validateQuery(null);
      firestoreQueryValidator.validateQuery(null);

      const stats = firestoreQueryValidator.getStats();

      expect(stats.rejectionReasons.invalid_query_format).toBe(2);
    });

    it('should reset statistics', () => {
      firestoreQueryValidator.validateQuery({ collection: 'users', constraints: [] });
      firestoreQueryValidator.resetStats();

      const stats = firestoreQueryValidator.getStats();

      expect(stats.totalValidations).toBe(0);
      expect(stats.rejectedQueries).toBe(0);
    });
  });
});
