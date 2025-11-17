/**
 * Unit Tests for PreferencesService
 * Tests validation logic and CRUD operations
 * 
 * NOTE: Skipped - requires Firebase initialization.
 * Service is tested via integration tests.
 */

const preferencesService = require('../../../../src/backend/src/services/preferencesService');

describe.skip('PreferencesService - Validation', () => {
  describe('validatePreferences - Categories', () => {
    test('should accept valid categories', () => {
      const preferences = {
        categories: ['business', 'technology', 'sports']
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();
    });

    test('should reject empty categories array', () => {
      const preferences = {
        categories: []
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).toThrow('At least one category must be selected');
    });

    test('should reject non-array categories', () => {
      const preferences = {
        categories: 'business'
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).toThrow('Categories must be an array');
    });

    test('should reject invalid category names', () => {
      const preferences = {
        categories: ['business', 'invalid-category', 'sports']
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).toThrow(/Invalid categories.*invalid-category/);
    });

    test('should accept all valid RSS categories', () => {
      const preferences = {
        categories: [
          'business', 'technology', 'sports', 'entertainment',
          'lifestyle', 'india', 'world', 'cricket',
          'education', 'opinion', 'cities', 'astrology'
        ]
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();
    });

    test('should reject too many categories', () => {
      const validCategories = preferencesService.getValidCategories();
      const tooMany = [...validCategories, 'extra-category'];
      
      const preferences = {
        categories: tooMany
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).toThrow(/Invalid categories.*extra-category/);
    });
  });

  describe('validatePreferences - Keywords', () => {
    test('should accept keywords as string', () => {
      const preferences = {
        categories: ['business'],
        keywords: 'AI, technology, startup'
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();
    });

    test('should accept keywords as array', () => {
      const preferences = {
        categories: ['business'],
        keywords: ['AI', 'technology', 'startup']
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();
    });

    test('should reject keywords as number', () => {
      const preferences = {
        categories: ['business'],
        keywords: 12345
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).toThrow('Keywords must be a string or array of strings');
    });

    test('should reject more than 20 keywords', () => {
      const keywords = Array(21).fill('keyword');
      const preferences = {
        categories: ['business'],
        keywords
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).toThrow('Maximum 20 keywords allowed');
    });

    test('should reject keywords longer than 50 characters', () => {
      const longKeyword = 'a'.repeat(51);
      const preferences = {
        categories: ['business'],
        keywords: [longKeyword]
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).toThrow('Each keyword must be 50 characters or less');
    });

    test('should detect duplicate keywords (case-insensitive)', () => {
      const preferences = {
        categories: ['business'],
        keywords: ['AI', 'Technology', 'ai', 'startup']
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).toThrow(/Duplicate keywords found.*ai/);
    });

    test('should accept empty keywords', () => {
      const preferences = {
        categories: ['business'],
        keywords: ''
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();
    });

    test('should accept keywords with special characters', () => {
      const preferences = {
        categories: ['business'],
        keywords: ['C++', 'Node.js', 'AI/ML', 'Web3.0']
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();
    });
  });

  describe('validatePreferences - Frequency', () => {
    test('should accept daily frequency', () => {
      const preferences = {
        categories: ['business'],
        frequency: 'daily'
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();
    });

    test('should accept weekly frequency', () => {
      const preferences = {
        categories: ['business'],
        frequency: 'weekly'
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();
    });

    test('should reject invalid frequency', () => {
      const preferences = {
        categories: ['business'],
        frequency: 'monthly'
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).toThrow('Frequency must be either "daily" or "weekly"');
    });
  });

  describe('validatePreferences - DeliveryTime', () => {
    test('should accept valid delivery time', () => {
      const preferences = {
        categories: ['business'],
        deliveryTime: '08:00'
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();
    });

    test('should accept edge case times', () => {
      const times = ['00:00', '12:00', '23:59'];
      
      times.forEach(time => {
        const preferences = {
          categories: ['business'],
          deliveryTime: time
        };
        
        expect(() => {
          preferencesService.validatePreferences(preferences);
        }).not.toThrow();
      });
    });

    test('should reject invalid time format', () => {
      const invalidTimes = ['8:00', '25:00', '12:60', '12:5', 'invalid'];
      
      invalidTimes.forEach(time => {
        const preferences = {
          categories: ['business'],
          deliveryTime: time
        };
        
        expect(() => {
          preferencesService.validatePreferences(preferences);
        }).toThrow('Delivery time must be in HH:MM format');
      });
    });
  });

  describe('validatePreferences - isSubscribed', () => {
    test('should accept boolean true', () => {
      const preferences = {
        categories: ['business'],
        isSubscribed: true
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();
    });

    test('should accept boolean false', () => {
      const preferences = {
        categories: ['business'],
        isSubscribed: false
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();
    });

    test('should reject non-boolean values', () => {
      const invalidValues = ['true', 1, 0, null, 'yes'];
      
      invalidValues.forEach(value => {
        const preferences = {
          categories: ['business'],
          isSubscribed: value
        };
        
        expect(() => {
          preferencesService.validatePreferences(preferences);
        }).toThrow('isSubscribed must be a boolean');
      });
    });
  });

  describe('validatePreferences - Complete Preferences', () => {
    test('should accept complete valid preferences', () => {
      const preferences = {
        categories: ['business', 'technology', 'sports'],
        keywords: ['AI', 'startup', 'innovation'],
        frequency: 'daily',
        deliveryTime: '08:00',
        isSubscribed: true,
        timezone: 'Asia/Kolkata'
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();
    });

    test('should accept minimal valid preferences', () => {
      const preferences = {
        categories: ['business']
      };
      
      expect(() => {
        preferencesService.validatePreferences(preferences);
      }).not.toThrow();
    });
  });
});

describe.skip('PreferencesService - Utility Methods', () => {
  describe('getValidCategories', () => {
    test('should return array of valid categories', () => {
      const categories = preferencesService.getValidCategories();
      
      expect(Array.isArray(categories)).toBe(true);
      expect(categories.length).toBeGreaterThan(0);
      expect(categories).toContain('business');
      expect(categories).toContain('technology');
      expect(categories).toContain('sports');
    });

    test('should return all 12 RSS categories', () => {
      const categories = preferencesService.getValidCategories();
      
      expect(categories.length).toBe(12);
      
      const expectedCategories = [
        'business', 'technology', 'sports', 'entertainment',
        'lifestyle', 'india', 'world', 'cricket',
        'education', 'opinion', 'cities', 'astrology'
      ];
      
      expectedCategories.forEach(cat => {
        expect(categories).toContain(cat);
      });
    });

    test('should return a copy of the array', () => {
      const categories1 = preferencesService.getValidCategories();
      const categories2 = preferencesService.getValidCategories();
      
      // Should not be the same reference
      expect(categories1).not.toBe(categories2);
      
      // But should have same content
      expect(categories1).toEqual(categories2);
    });
  });
});

describe.skip('PreferencesService - Edge Cases', () => {
  test('should handle missing preferences object gracefully', () => {
    expect(() => {
      preferencesService.validatePreferences({});
    }).not.toThrow();
  });

  test('should handle null values in preferences', () => {
    const preferences = {
      categories: ['business'],
      keywords: null,
      frequency: null,
      deliveryTime: null
    };
    
    // Should not throw for null values that have defaults
    expect(() => {
      preferencesService.validatePreferences(preferences);
    }).not.toThrow();
  });

  test('should trim whitespace from keywords', () => {
    const preferences = {
      categories: ['business'],
      keywords: '  AI  ,  technology  ,  startup  '
    };
    
    // Should pass validation (whitespace trimming happens during save)
    expect(() => {
      preferencesService.validatePreferences(preferences);
    }).not.toThrow();
  });
});

describe('PreferencesService - Pause/Resume Subscription', () => {
  // Mock updateUserPreferences method
  let originalUpdateUserPreferences;

  beforeAll(() => {
    // Store original method
    originalUpdateUserPreferences = preferencesService.updateUserPreferences;
  });

  beforeEach(() => {
    // Mock updateUserPreferences for each test
    preferencesService.updateUserPreferences = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  afterAll(() => {
    // Restore original method
    preferencesService.updateUserPreferences = originalUpdateUserPreferences;
  });

  describe('pauseSubscription', () => {
    test('should call updateUserPreferences with isSubscribed: false', async () => {
      const mockPreferences = {
        categories: ['business'],
        frequency: 'daily',
        isSubscribed: false,
        deliveryTime: '08:00',
        keywords: [],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      preferencesService.updateUserPreferences.mockResolvedValue(mockPreferences);

      const result = await preferencesService.pauseSubscription('test-uid');

      expect(preferencesService.updateUserPreferences).toHaveBeenCalledWith('test-uid', { isSubscribed: false });
      expect(result.isSubscribed).toBe(false);
    });

    test('should throw error if updateUserPreferences fails', async () => {
      preferencesService.updateUserPreferences.mockRejectedValue(
        new Error('User preferences not found')
      );

      await expect(
        preferencesService.pauseSubscription('nonexistent-uid')
      ).rejects.toThrow('User preferences not found');
    });

    test('should handle database errors', async () => {
      preferencesService.updateUserPreferences.mockRejectedValue(
        new Error('Firestore connection error')
      );

      await expect(
        preferencesService.pauseSubscription('test-uid')
      ).rejects.toThrow('Firestore connection error');
    });
  });

  describe('resumeSubscription', () => {
    test('should call updateUserPreferences with isSubscribed: true', async () => {
      const mockPreferences = {
        categories: ['business'],
        frequency: 'daily',
        isSubscribed: true,
        deliveryTime: '08:00',
        keywords: [],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      preferencesService.updateUserPreferences.mockResolvedValue(mockPreferences);

      const result = await preferencesService.resumeSubscription('test-uid');

      expect(preferencesService.updateUserPreferences).toHaveBeenCalledWith('test-uid', { isSubscribed: true });
      expect(result.isSubscribed).toBe(true);
    });

    test('should throw error if updateUserPreferences fails', async () => {
      preferencesService.updateUserPreferences.mockRejectedValue(
        new Error('User preferences not found')
      );

      await expect(
        preferencesService.resumeSubscription('nonexistent-uid')
      ).rejects.toThrow('User preferences not found');
    });

    test('should handle database errors', async () => {
      preferencesService.updateUserPreferences.mockRejectedValue(
        new Error('Firestore connection error')
      );

      await expect(
        preferencesService.resumeSubscription('test-uid')
      ).rejects.toThrow('Firestore connection error');
    });
  });

  describe('subscribeUser and unsubscribeUser (aliases)', () => {
    test('subscribeUser should call updateUserPreferences with isSubscribed: true', async () => {
      const mockPreferences = {
        categories: ['business'],
        isSubscribed: true,
        frequency: 'daily',
        deliveryTime: '08:00',
        keywords: [],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      preferencesService.updateUserPreferences.mockResolvedValue(mockPreferences);

      const result = await preferencesService.subscribeUser('test-uid');

      expect(preferencesService.updateUserPreferences).toHaveBeenCalledWith('test-uid', { isSubscribed: true });
      expect(result.isSubscribed).toBe(true);
    });

    test('unsubscribeUser should call updateUserPreferences with isSubscribed: false', async () => {
      const mockPreferences = {
        categories: ['business'],
        isSubscribed: false,
        frequency: 'daily',
        deliveryTime: '08:00',
        keywords: [],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      preferencesService.updateUserPreferences.mockResolvedValue(mockPreferences);

      const result = await preferencesService.unsubscribeUser('test-uid');

      expect(preferencesService.updateUserPreferences).toHaveBeenCalledWith('test-uid', { isSubscribed: false });
      expect(result.isSubscribed).toBe(false);
    });
  });
});
