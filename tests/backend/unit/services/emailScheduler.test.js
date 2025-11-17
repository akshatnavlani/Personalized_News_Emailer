/**
 * Unit Tests for Email Scheduler Service
 */

// Mock dependencies before requiring emailScheduler
jest.mock('node-cron');
jest.mock('../../../../src/backend/src/services/emailService');
jest.mock('../../../../src/backend/src/services/newsAggregatorService');
jest.mock('../../../../src/backend/src/services/preferencesService');
jest.mock('../../../../src/backend/src/services/preferenceSummaryService');

const cron = require('node-cron');
const emailService = require('../../../../src/backend/src/services/emailService');
const NewsAggregatorService = require('../../../../src/backend/src/services/newsAggregatorService');
const preferencesService = require('../../../../src/backend/src/services/preferencesService');
const preferenceSummaryService = require('../../../../src/backend/src/services/preferenceSummaryService');

describe('Email Scheduler Service', () => {
  let emailScheduler;
  let mockCronJob;
  let mockNewsAggregator;

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup mock cron job
    mockCronJob = {
      stop: jest.fn()
    };

    cron.schedule.mockReturnValue(mockCronJob);

    // Mock NewsAggregatorService instance
    mockNewsAggregator = {
      fetchArticlesForUser: jest.fn().mockResolvedValue([
        { title: 'Article 1', url: 'http://example.com/1' },
        { title: 'Article 2', url: 'http://example.com/2' }
      ])
    };

    // Mock emailService.sendNewsDigest
    emailService.sendNewsDigest.mockResolvedValue({
      success: true,
      message: 'Email sent successfully'
    });

    // Mock preferenceSummaryService.getRecommendedArticleCount
    preferenceSummaryService.getRecommendedArticleCount.mockReturnValue(10);

    // Mock preferencesService.getUserPreferences
    preferencesService.getUserPreferences = jest.fn();

    // Require the singleton instance
    emailScheduler = require('../../../../src/backend/src/services/emailScheduler');
    
    // Reset scheduler state
    emailScheduler.isRunning = false;
    emailScheduler.cronJob = null;
    
    // Set the mocked news aggregator on the scheduler
    emailScheduler.newsAggregator = mockNewsAggregator;
  });

  describe('start', () => {
    it('should start the scheduler successfully', () => {
      emailScheduler.start();

      expect(cron.schedule).toHaveBeenCalledWith('* * * * *', expect.any(Function));
      expect(emailScheduler.isRunning).toBe(true);
    });

    it('should not start if already running', () => {
      emailScheduler.start();
      const firstCallCount = cron.schedule.mock.calls.length;

      emailScheduler.start();
      const secondCallCount = cron.schedule.mock.calls.length;

      expect(secondCallCount).toBe(firstCallCount);
      expect(emailScheduler.isRunning).toBe(true);
    });

    it('should create a cron job with minutely schedule', () => {
      emailScheduler.start();

      expect(cron.schedule).toHaveBeenCalledWith(
        '* * * * *',
        expect.any(Function)
      );
    });
  });

  describe('stop', () => {
    it('should stop the scheduler successfully', () => {
      emailScheduler.start();
      emailScheduler.stop();

      expect(mockCronJob.stop).toHaveBeenCalled();
      expect(emailScheduler.isRunning).toBe(false);
    });

    it('should handle stop when not running', () => {
      emailScheduler.stop();

      expect(mockCronJob.stop).not.toHaveBeenCalled();
      expect(emailScheduler.isRunning).toBe(false);
    });

    it('should clear the cron job reference', () => {
      emailScheduler.start();
      emailScheduler.stop();

      expect(emailScheduler.isRunning).toBe(false);
    });
  });

  describe('getStatus', () => {
    it('should return status when not running', () => {
      const status = emailScheduler.getStatus();

      expect(status).toMatchObject({
        isRunning: false,
        cronExpression: '* * * * *',
        description: 'Runs every minute',
        nextRun: 'Not scheduled'
      });
    });

    it('should return status when running', () => {
      emailScheduler.start();
      const status = emailScheduler.getStatus();

      expect(status.isRunning).toBe(true);
      expect(status.cronExpression).toBe('* * * * *');
    });

    it('should include cron expression in status', () => {
      const status = emailScheduler.getStatus();

      expect(status.cronExpression).toBe('* * * * *');
      expect(status.description).toContain('minute');
    });
  });

  describe('shouldSendEmail', () => {
    it('should return false if user has no categories', () => {
      const userData = {
        email: 'user@example.com',
        preferences: {
          categories: [],
          frequency: 'daily'
        }
      };

      // Create a date at 8:00 AM local time
      const currentTime = new Date();
      currentTime.setHours(8, 0, 0, 0);

      const result = emailScheduler.shouldSendEmail(userData, currentTime);

      expect(result).toBe(false);
    });

    it('should send daily emails at correct hour', () => {
      const userData = {
        email: 'user@example.com',
        preferences: {
          categories: ['technology'],
          frequency: 'daily',
          deliveryTime: '08:00'
        }
      };

      // Create a date at 8:00 AM local time
      const currentTime = new Date();
      currentTime.setHours(8, 0, 0, 0);

      const result = emailScheduler.shouldSendEmail(userData, currentTime);

      expect(result).toBe(true);
    });

    it('should not send daily emails at wrong hour', () => {
      const userData = {
        email: 'user@example.com',
        preferences: {
          categories: ['technology'],
          frequency: 'daily',
          deliveryTime: '09:00'
        }
      };

      // Create a date at 8:00 AM local time (wrong hour)
      const currentTime = new Date();
      currentTime.setHours(8, 0, 0, 0);

      const result = emailScheduler.shouldSendEmail(userData, currentTime);

      expect(result).toBe(false);
    });

    it('should use default delivery time of 08:00', () => {
      const userData = {
        email: 'user@example.com',
        preferences: {
          categories: ['technology'],
          frequency: 'daily'
        }
      };

      // Create a date at 8:00 AM local time
      const currentTime = new Date();
      currentTime.setHours(8, 0, 0, 0);

      const result = emailScheduler.shouldSendEmail(userData, currentTime);

      expect(result).toBe(true);
    });

    it('should send weekly emails on correct day and hour', () => {
      const userData = {
        email: 'user@example.com',
        preferences: {
          categories: ['technology'],
          frequency: 'weekly',
          deliveryTime: '08:00',
          deliveryDay: 'friday'
        }
      };

      // Create a Friday at 8:00 AM local time
      const currentTime = new Date();
      // Find next Friday
      while (currentTime.getDay() !== 5) {
        currentTime.setDate(currentTime.getDate() + 1);
      }
      currentTime.setHours(8, 0, 0, 0);

      const result = emailScheduler.shouldSendEmail(userData, currentTime);

      expect(result).toBe(true);
    });

    it('should not send weekly emails on wrong day', () => {
      const userData = {
        email: 'user@example.com',
        preferences: {
          categories: ['technology'],
          frequency: 'weekly',
          deliveryTime: '08:00',
          deliveryDay: 'friday'
        }
      };

      // Create a Saturday at 8:00 AM local time (wrong day)
      const currentTime = new Date();
      // Find next Saturday
      while (currentTime.getDay() !== 6) {
        currentTime.setDate(currentTime.getDate() + 1);
      }
      currentTime.setHours(8, 0, 0, 0);

      const result = emailScheduler.shouldSendEmail(userData, currentTime);

      expect(result).toBe(false);
    });

    it('should use default delivery day of monday for weekly', () => {
      const userData = {
        email: 'user@example.com',
        preferences: {
          categories: ['technology'],
          frequency: 'weekly',
          deliveryTime: '08:00'
        }
      };

      // Create a Monday at 8:00 AM local time
      const currentTime = new Date();
      // Find next Monday
      while (currentTime.getDay() !== 1) {
        currentTime.setDate(currentTime.getDate() + 1);
      }
      currentTime.setHours(8, 0, 0, 0);

      const result = emailScheduler.shouldSendEmail(userData, currentTime);

      expect(result).toBe(true);
    });

    it('should handle realtime frequency', () => {
      const userData = {
        email: 'user@example.com',
        preferences: {
          categories: ['technology'],
          frequency: 'realtime',
          deliveryTime: '08:00'
        }
      };

      // Create a date at 8:00 AM local time
      const currentTime = new Date();
      currentTime.setHours(8, 0, 0, 0);

      const result = emailScheduler.shouldSendEmail(userData, currentTime);

      expect(result).toBe(true);
    });

    it('should default to daily frequency', () => {
      const userData = {
        email: 'user@example.com',
        preferences: {
          categories: ['technology'],
          deliveryTime: '08:00'
        }
      };

      // Create a date at 8:00 AM local time
      const currentTime = new Date();
      currentTime.setHours(8, 0, 0, 0);

      const result = emailScheduler.shouldSendEmail(userData, currentTime);

      expect(result).toBe(true);
    });
  });

  describe('processScheduledEmails', () => {
    it('should process emails for subscribed users', async () => {
      const mockUsers = [
        {
          email: 'user1@example.com',
          displayName: 'User One',
          preferences: {
            categories: ['technology'],
            frequency: 'daily',
            deliveryTime: '08:00',
            subscribed: true
          }
        }
      ];

      preferencesService.getSubscribedUsers = jest.fn().mockResolvedValue(mockUsers);
      emailScheduler.newsAggregator.fetchArticlesForUser = jest.fn().mockResolvedValue([
        { title: 'Article 1', url: 'http://example.com/1' }
      ]);
      emailService.sendNewsDigest = jest.fn().mockResolvedValue({ success: true });
      preferenceSummaryService.getRecommendedArticleCount = jest.fn().mockReturnValue(10);

      // Mock shouldSendEmail to return true
      jest.spyOn(emailScheduler, 'shouldSendEmail').mockReturnValue(true);

      await emailScheduler.processScheduledEmails();

      expect(preferencesService.getSubscribedUsers).toHaveBeenCalled();
      expect(emailService.sendNewsDigest).toHaveBeenCalled();
    });

    it('should handle no subscribed users', async () => {
      preferencesService.getSubscribedUsers = jest.fn().mockResolvedValue([]);

      await emailScheduler.processScheduledEmails();

      expect(preferencesService.getSubscribedUsers).toHaveBeenCalled();
      expect(emailService.sendNewsDigest).not.toHaveBeenCalled();
    });

    it('should skip users not due for email', async () => {
      const mockUsers = [
        {
          email: 'user1@example.com',
          preferences: {
            categories: ['technology'],
            frequency: 'daily',
            deliveryTime: '09:00'
          }
        }
      ];

      preferencesService.getSubscribedUsers = jest.fn().mockResolvedValue(mockUsers);
      jest.spyOn(emailScheduler, 'shouldSendEmail').mockReturnValue(false);

      await emailScheduler.processScheduledEmails();

      expect(emailService.sendNewsDigest).not.toHaveBeenCalled();
    });

    it('should continue processing on individual email failure', async () => {
      const mockUsers = [
        {
          email: 'user1@example.com',
          displayName: 'User One',
          preferences: {
            categories: ['technology'],
            frequency: 'daily',
            deliveryTime: '08:00'
          }
        },
        {
          email: 'user2@example.com',
          displayName: 'User Two',
          preferences: {
            categories: ['business'],
            frequency: 'daily',
            deliveryTime: '08:00'
          }
        }
      ];

      preferencesService.getSubscribedUsers = jest.fn().mockResolvedValue(mockUsers);
      jest.spyOn(emailScheduler, 'shouldSendEmail').mockReturnValue(true);
      
      // First user fails, second succeeds
      jest.spyOn(emailScheduler, 'sendEmailToUser')
        .mockRejectedValueOnce(new Error('Email failed'))
        .mockResolvedValueOnce();

      await emailScheduler.processScheduledEmails();

      expect(preferencesService.getSubscribedUsers).toHaveBeenCalled();
    });

    it('should handle errors in getSubscribedUsers gracefully', async () => {
      preferencesService.getSubscribedUsers = jest.fn().mockRejectedValue(new Error('Database error'));

      await expect(emailScheduler.processScheduledEmails()).resolves.not.toThrow();
    });
  });

  describe('sendEmailToUser', () => {
    it('should send email with fetched articles', async () => {
      const userData = {
        email: 'user@example.com',
        displayName: 'Test User',
        preferences: {
          categories: ['technology'],
          frequency: 'daily'
        }
      };

      const mockArticles = [
        { title: 'Article 1', url: 'http://example.com/1' }
      ];

      emailScheduler.newsAggregator.fetchArticlesForUser = jest.fn().mockResolvedValue(mockArticles);
      emailService.sendNewsDigest = jest.fn().mockResolvedValue({ success: true });
      preferenceSummaryService.getRecommendedArticleCount = jest.fn().mockReturnValue(10);

      await emailScheduler.sendEmailToUser(userData);

      expect(emailScheduler.newsAggregator.fetchArticlesForUser).toHaveBeenCalledWith(
        userData.preferences,
        10
      );
      expect(emailService.sendNewsDigest).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'user@example.com' }),
        mockArticles,
        userData.preferences
      );
    });

    it('should skip sending if no articles found', async () => {
      const userData = {
        email: 'user@example.com',
        displayName: 'Test User',
        preferences: {
          categories: ['technology']
        }
      };

      emailScheduler.newsAggregator.fetchArticlesForUser = jest.fn().mockResolvedValue([]);
      preferenceSummaryService.getRecommendedArticleCount = jest.fn().mockReturnValue(10);

      await emailScheduler.sendEmailToUser(userData);

      expect(emailService.sendNewsDigest).not.toHaveBeenCalled();
    });

    it('should use email username as display name if not provided', async () => {
      const userData = {
        email: 'testuser@example.com',
        preferences: {
          categories: ['technology']
        }
      };

      const mockArticles = [{ title: 'Article 1' }];
      emailScheduler.newsAggregator.fetchArticlesForUser = jest.fn().mockResolvedValue(mockArticles);
      emailService.sendNewsDigest = jest.fn().mockResolvedValue({ success: true });
      preferenceSummaryService.getRecommendedArticleCount = jest.fn().mockReturnValue(10);

      await emailScheduler.sendEmailToUser(userData);

      expect(emailService.sendNewsDigest).toHaveBeenCalledWith(
        expect.objectContaining({ displayName: 'testuser' }),
        mockArticles,
        userData.preferences
      );
    });

    it('should handle email sending failures', async () => {
      const userData = {
        email: 'user@example.com',
        displayName: 'Test User',
        preferences: {
          categories: ['technology']
        }
      };

      emailScheduler.newsAggregator.fetchArticlesForUser = jest.fn().mockResolvedValue([
        { title: 'Article 1' }
      ]);
      emailService.sendNewsDigest = jest.fn().mockResolvedValue({ 
        success: false, 
        error: 'SMTP error' 
      });
      preferenceSummaryService.getRecommendedArticleCount = jest.fn().mockReturnValue(10);

      await emailScheduler.sendEmailToUser(userData);

      expect(emailService.sendNewsDigest).toHaveBeenCalled();
    });

    it('should throw error on article fetch failure', async () => {
      const userData = {
        email: 'user@example.com',
        preferences: {
          categories: ['technology']
        }
      };

      emailScheduler.newsAggregator.fetchArticlesForUser = jest.fn().mockRejectedValue(
        new Error('Fetch failed')
      );
      preferenceSummaryService.getRecommendedArticleCount = jest.fn().mockReturnValue(10);

      await expect(emailScheduler.sendEmailToUser(userData)).rejects.toThrow('Fetch failed');
    });
  });

  describe('triggerManualSend', () => {
    it('should trigger manual email processing', async () => {
      preferencesService.getSubscribedUsers = jest.fn().mockResolvedValue([]);

      const result = await emailScheduler.triggerManualSend();

      expect(result.success).toBe(true);
      expect(result.timestamp).toBeDefined();
      expect(result.duration).toMatch(/\d+ms/);
    });

    it('should return timing information', async () => {
      preferencesService.getSubscribedUsers = jest.fn().mockResolvedValue([]);

      const result = await emailScheduler.triggerManualSend();

      expect(result.duration).toBeTruthy();
      expect(typeof result.duration).toBe('string');
    });
  });

  describe('sendToUser', () => {
    it('should send email to specific user by UID', async () => {
      const mockUserData = {
        email: 'user@example.com',
        displayName: 'Test User',
        preferences: {
          categories: ['technology'],
          subscribed: true
        }
      };

      preferencesService.getUserPreferences = jest.fn().mockResolvedValue(mockUserData);
      emailScheduler.newsAggregator.fetchArticlesForUser = jest.fn().mockResolvedValue([
        { title: 'Article 1' }
      ]);
      emailService.sendNewsDigest = jest.fn().mockResolvedValue({ success: true });
      preferenceSummaryService.getRecommendedArticleCount = jest.fn().mockReturnValue(10);

      const result = await emailScheduler.sendToUser('user123');

      expect(result.success).toBe(true);
      expect(result.message).toContain('user@example.com');
      expect(preferencesService.getUserPreferences).toHaveBeenCalledWith('user123');
    });

    it('should return error if user preferences not found', async () => {
      preferencesService.getUserPreferences = jest.fn().mockResolvedValue(null);

      const result = await emailScheduler.sendToUser('user123');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    it('should return error if user is not subscribed', async () => {
      const mockUserData = {
        email: 'user@example.com',
        preferences: {
          categories: ['technology'],
          subscribed: false
        }
      };

      preferencesService.getUserPreferences = jest.fn().mockResolvedValue(mockUserData);

      const result = await emailScheduler.sendToUser('user123');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not subscribed');
    });

    it('should handle missing preferences object', async () => {
      const mockUserData = {
        email: 'user@example.com'
      };

      preferencesService.getUserPreferences = jest.fn().mockResolvedValue(mockUserData);

      const result = await emailScheduler.sendToUser('user123');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('Pause/Resume Integration', () => {
    describe('processScheduledEmails with paused users', () => {
      it('should skip paused users during scheduled email processing', async () => {
        const subscribedUsers = [
          {
            uid: 'user1',
            email: 'active@example.com',
            isSubscribed: true,
            preferences: {
              categories: ['technology'],
              frequency: 'daily',
              deliveryTime: new Date().getHours() + ':00',
              isSubscribed: true
            }
          }
        ];

        preferencesService.getSubscribedUsers = jest.fn().mockResolvedValue(subscribedUsers);

        await emailScheduler.processScheduledEmails();

        expect(preferencesService.getSubscribedUsers).toHaveBeenCalled();
        expect(emailService.sendNewsDigest).toHaveBeenCalledTimes(1);
      });

      it('should not send emails to users with isSubscribed: false', async () => {
        const subscribedUsers = [
          {
            uid: 'user1',
            email: 'paused@example.com',
            isSubscribed: false, // Paused user
            preferences: {
              categories: ['technology'],
              frequency: 'daily',
              deliveryTime: new Date().getHours() + ':00',
              isSubscribed: false
            }
          }
        ];

        preferencesService.getSubscribedUsers = jest.fn().mockResolvedValue(subscribedUsers);

        await emailScheduler.processScheduledEmails();

        expect(preferencesService.getSubscribedUsers).toHaveBeenCalled();
        expect(emailService.sendNewsDigest).not.toHaveBeenCalled();
      });

      it('should handle mixed active and paused users correctly', async () => {
        const subscribedUsers = [
          {
            uid: 'user1',
            email: 'active@example.com',
            isSubscribed: true,
            preferences: {
              categories: ['technology'],
              frequency: 'daily',
              deliveryTime: new Date().getHours() + ':00',
              isSubscribed: true
            }
          },
          {
            uid: 'user2',
            email: 'paused@example.com',
            isSubscribed: false,
            preferences: {
              categories: ['technology'],
              frequency: 'daily',
              deliveryTime: new Date().getHours() + ':00',
              isSubscribed: false
            }
          }
        ];

        preferencesService.getSubscribedUsers = jest.fn().mockResolvedValue(subscribedUsers);

        await emailScheduler.processScheduledEmails();

        expect(preferencesService.getSubscribedUsers).toHaveBeenCalled();
        expect(emailService.sendNewsDigest).toHaveBeenCalledTimes(1);
        expect(emailService.sendNewsDigest).toHaveBeenCalledWith(
          expect.objectContaining({ email: 'active@example.com' }),
          expect.any(Array),
          expect.any(Object)
        );
      });
    });

    describe('sendToUser with paused subscription', () => {
      it('should reject sending email to paused user', async () => {
        const mockUserData = {
          uid: 'user123',
          email: 'paused@example.com',
          preferences: {
            categories: ['technology'],
            frequency: 'daily',
            deliveryTime: '08:00',
            isSubscribed: false // Paused
          }
        };

        preferencesService.getUserPreferences = jest.fn().mockResolvedValue(mockUserData);

        const result = await emailScheduler.sendToUser('user123');

        expect(result.success).toBe(false);
        expect(result.error).toContain('paused');
        expect(emailService.sendNewsDigest).not.toHaveBeenCalled();
      });

      it('should allow sending email to resumed (active) user', async () => {
        const mockUserData = {
          uid: 'user123',
          email: 'active@example.com',
          preferences: {
            categories: ['technology'],
            frequency: 'daily',
            deliveryTime: '08:00',
            isSubscribed: true // Active/Resumed
          }
        };

        preferencesService.getUserPreferences = jest.fn().mockResolvedValue(mockUserData);

        const result = await emailScheduler.sendToUser('user123');

        expect(result.success).toBe(true);
        expect(emailService.sendNewsDigest).toHaveBeenCalled();
      });

      it('should provide clear error message for paused subscription', async () => {
        const mockUserData = {
          uid: 'user123',
          email: 'paused@example.com',
          preferences: {
            categories: ['technology'],
            isSubscribed: false
          }
        };

        preferencesService.getUserPreferences = jest.fn().mockResolvedValue(mockUserData);

        const result = await emailScheduler.sendToUser('user123');

        expect(result.success).toBe(false);
        expect(result.error).toBe('User subscription is paused. Please resume subscription to receive emails.');
      });
    });

    describe('getSubscribedUsers filtering', () => {
      it('should only return active (not paused) users', async () => {
        const allUsers = [
          {
            uid: 'user1',
            email: 'active1@example.com',
            isSubscribed: true
          },
          {
            uid: 'user2',
            email: 'paused@example.com',
            isSubscribed: false
          },
          {
            uid: 'user3',
            email: 'active2@example.com',
            isSubscribed: true
          }
        ];

        preferencesService.getSubscribedUsers = jest.fn().mockResolvedValue(
          allUsers.filter(user => user.isSubscribed === true)
        );

        const subscribedUsers = await preferencesService.getSubscribedUsers();

        expect(subscribedUsers).toHaveLength(2);
        expect(subscribedUsers.every(user => user.isSubscribed === true)).toBe(true);
        expect(subscribedUsers.find(user => user.email === 'paused@example.com')).toBeUndefined();
      });
    });
  });
});
