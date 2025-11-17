const cron = require('node-cron');
const emailService = require('./emailService');
const NewsAggregatorService = require('./newsAggregatorService');
const preferencesService = require('./preferencesService');
const preferenceSummaryService = require('./preferenceSummaryService');

/**
 * EmailScheduler - Automates email sending based on user preferences
 * 
 * Runs cron jobs to check user schedules and send news digests
 * at their preferred times and frequencies
 */
class EmailScheduler {
  constructor() {
    this.newsAggregator = new NewsAggregatorService();
    this.preferencesService = preferencesService; // Use singleton instance
    this.cronJob = null;
    this.isRunning = false;
    this.sentEmails = new Map(); // Track sent emails to prevent duplicates: uid -> timestamp
  }

  /**
   * Start the email scheduler
   * Runs every minute to check if any emails need to be sent
   */
  start() {
    if (this.isRunning) {
      console.log('⚠️  Email scheduler is already running');
      return;
    }

    // Run every minute for precise timing
    this.cronJob = cron.schedule('* * * * *', async () => {
      console.log('\n⏰ Email scheduler triggered:', new Date().toISOString());
      await this.processScheduledEmails();
    });

    this.isRunning = true;
    console.log('✅ Email scheduler started (runs every minute)');
    console.log('🔍 Scheduler will check for emails at:', new Date().toLocaleString());
    console.log('📋 Scheduler cron expression:', '* * * * *');
  }

  /**
   * Stop the email scheduler
   */
  stop() {
    if (this.cronJob) {
      this.cronJob.stop();
      this.isRunning = false;
      console.log('🛑 Email scheduler stopped');
    }
  }

  /**
   * Destroy the email scheduler and clean up resources
   * This ensures the cron job is fully destroyed and doesn't prevent process exit
   */
  destroy() {
    if (this.cronJob) {
      this.cronJob.stop();
      this.cronJob.destroy();
      this.cronJob = null;
      this.isRunning = false;
      console.log('🛑 Email scheduler destroyed');
    }
  }

  /**
   * Process all scheduled emails
   * Checks all subscribed users and sends emails if due
   * Automatically skips paused users (isSubscribed: false)
   */
  async processScheduledEmails() {
    try {
      const currentTime = new Date();
      console.log('📊 Checking for scheduled emails...');
      console.log('🕐 Current server time:', currentTime.toLocaleString());
      console.log('⏰ Current time (HH:MM):', `${currentTime.getHours()}:${String(currentTime.getMinutes()).padStart(2, '0')}`);

      // Get all subscribed users (excludes paused subscriptions)
      console.log('🔍 Fetching subscribed users from Firestore...');
      const subscribedUsers = await this.preferencesService.getSubscribedUsers();
      console.log(`👥 Found ${subscribedUsers.length} active subscribed users (paused users excluded)`);

      if (subscribedUsers.length === 0) {
        console.log('ℹ️  No subscribed users found');
        return;
      }

      let emailsSent = 0;
      let emailsFailed = 0;
      let emailsSkipped = 0;

      // Check each user's schedule
      console.log('\n🔄 Checking each user\'s schedule...');
      for (const userData of subscribedUsers) {
        try {
          console.log(`\n👤 Checking user: ${userData.email}`);
          console.log(`   UID: ${userData.uid}`);
          console.log(`   Subscribed: ${userData.isSubscribed !== false}`);
          console.log(`   Delivery time: ${userData.preferences?.deliveryTime || 'Not set'}`);
          console.log(`   Frequency: ${userData.preferences?.frequency || 'Not set'}`);
          console.log(`   Categories: ${userData.preferences?.categories?.length || 0}`);
          
          // Double-check subscription status (defensive programming)
          if (userData.isSubscribed === false) {
            console.log(`⏸️  Skipping paused user: ${userData.email}`);
            emailsSkipped++;
            continue;
          }

          const shouldSend = this.shouldSendEmail(userData, currentTime);

          if (shouldSend) {
            console.log(`✅ Time match! Sending email to ${userData.email}...`);
            await this.sendEmailToUser(userData);
            emailsSent++;
          } else {
            console.log(`⏭️  Not time yet for ${userData.email}`);
            emailsSkipped++;
          }
        } catch (error) {
          console.error(`❌ Failed to send email to ${userData.email}:`, error.message);
          emailsFailed++;
        }
      }

      console.log('\n' + '='.repeat(60));
      console.log(`📊 Email processing complete:`);
      console.log(`   ✅ Sent: ${emailsSent}`);
      console.log(`   ❌ Failed: ${emailsFailed}`);
      console.log(`   ⏭️  Skipped: ${emailsSkipped}`);
      console.log('='.repeat(60) + '\n');
    } catch (error) {
      console.error('❌ Error in processScheduledEmails:', error.message);
      console.error('Stack trace:', error.stack);
    }
  }

  /**
   * Determine if an email should be sent to a user now
   * @param {Object} userData - User data with preferences
   * @param {Date} currentTime - Current time
   * @returns {boolean} True if email should be sent
   */
  shouldSendEmail(userData, currentTime) {
    const preferences = userData.preferences;

    // Check if user has email
    if (!userData.email) {
      console.warn(`⚠️  User ${userData.uid} has no email address`);
      return false;
    }

    // Check if user has categories selected
    if (!preferences.categories || preferences.categories.length === 0) {
      return false;
    }

    // Get frequency (default to daily)
    const frequency = preferences.frequency || 'daily';

    // Get preferred delivery time (default to 8:00 AM)
    const deliveryTime = preferences.deliveryTime || '08:00';
    const [preferredHour, preferredMinute = 0] = deliveryTime.split(':').map(Number);

    const currentHour = currentTime.getHours();
    const currentMinute = currentTime.getMinutes();

    console.log(`   🔍 Time check:`);
    console.log(`      Current: ${currentHour}:${String(currentMinute).padStart(2, '0')}`);
    console.log(`      Preferred: ${preferredHour}:${String(preferredMinute).padStart(2, '0')}`);
    console.log(`      Match: ${currentHour === preferredHour && currentMinute === preferredMinute}`);

    // Check if current time matches preferred time exactly
    const isCorrectTime = currentHour === preferredHour && currentMinute === preferredMinute;
    
    if (!isCorrectTime) {
      console.log(`   ⏰ Time mismatch - not sending yet`);
      return false;
    }
    
    console.log(`   ✅ Time matches!`);

    // Check if we've already sent an email to this user in the last 60 minutes
    const lastSent = this.sentEmails.get(userData.uid);
    if (lastSent) {
      const timeSinceLastSend = currentTime - lastSent;
      const oneHourInMs = 60 * 60 * 1000;
      if (timeSinceLastSend < oneHourInMs) {
        console.log(`⏸️  Already sent to ${userData.email} ${Math.round(timeSinceLastSend / 1000 / 60)} minutes ago, skipping`);
        return false;
      }
    }

    // For daily frequency, send every day at the preferred time
    if (frequency === 'daily') {
      return true;
    }

    // For weekly frequency, check if it's the right day
    if (frequency === 'weekly') {
      const preferredDay = preferences.deliveryDay || 'monday';
      const dayMap = {
        sunday: 0,
        monday: 1,
        tuesday: 2,
        wednesday: 3,
        thursday: 4,
        friday: 5,
        saturday: 6
      };
      const currentDay = currentTime.getDay();
      return currentDay === dayMap[preferredDay.toLowerCase()];
    }

    // For realtime, always send (though this should use a different mechanism)
    if (frequency === 'realtime') {
      return true;
    }

    return false;
  }

  /**
   * Send news digest email to a specific user
   * @param {Object} userData - User data with email and preferences
   */
  async sendEmailToUser(userData) {
    try {
      const { email, displayName, preferences } = userData;

      console.log(`\n📬 Preparing email for ${email}...`);
      
      // Get recommended article count based on preferences
      const articleCount = preferenceSummaryService.getRecommendedArticleCount(preferences);
      console.log(`   📊 Recommended article count: ${articleCount}`);

      // Fetch articles based on user preferences
      console.log(`   🔍 Fetching articles from RSS feeds...`);
      const articles = await this.newsAggregator.fetchArticlesForUser(preferences, articleCount);
      console.log(`   📰 Found ${articles.length} articles`);

      if (articles.length === 0) {
        console.log(`ℹ️  No articles found for ${email}, skipping email`);
        return;
      }

      // Create user object with uid for unsubscribe functionality
      const userWithUid = {
        uid: userData.uid,
        email,
        displayName: displayName || email.split('@')[0]
      };

      // Send email
      console.log(`   📧 Connecting to email service...`);
      console.log(`   📤 Sending to: ${email}`);
      console.log(`   📝 Articles in digest: ${articles.length}`);
      
      const result = await emailService.sendNewsDigest(userWithUid, articles, preferences);

      if (result.success) {
        console.log(`\n✅ ✅ ✅ Successfully sent email to ${email} (${articles.length} articles)`);
        console.log(`   📬 Email delivered at: ${new Date().toLocaleString()}`);
        
        // Track sent email to prevent duplicates
        this.sentEmails.set(userData.uid, new Date());
        console.log(`   💾 Tracked sent email to prevent duplicates`);
        
        // Clean up old entries (older than 1 hour)
        const oneHourAgo = Date.now() - (60 * 60 * 1000);
        for (const [uid, timestamp] of this.sentEmails.entries()) {
          if (timestamp < oneHourAgo) {
            this.sentEmails.delete(uid);
          }
        }
      } else {
        console.error(`❌ Failed to send email to ${email}:`, result.error);
      }
    } catch (error) {
      console.error(`❌ Error sending email to ${userData.email}:`, error.message);
      throw error;
    }
  }

  /**
   * Manually trigger email sending for all subscribed users (testing)
   * @returns {Promise<Object>} Results summary
   */
  async triggerManualSend() {
    console.log('🚀 Manual email trigger initiated...');
    
    const startTime = Date.now();
    await this.processScheduledEmails();
    const duration = Date.now() - startTime;

    return {
      success: true,
      duration: `${duration}ms`,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Send email to a specific user by UID (testing)
   * @param {string} uid - User ID
   * @returns {Promise<Object>} Send result
   */
  async sendToUser(uid) {
    try {
      console.log(`📧 Sending email to user ${uid}...`);

      // Get user preferences
      const userData = await this.preferencesService.getUserPreferences(uid);

      if (!userData || !userData.preferences) {
        throw new Error('User preferences not found');
      }

      // Check if subscription is active (not paused)
      if (userData.preferences.isSubscribed === false) {
        throw new Error('User subscription is paused. Please resume subscription to receive emails.');
      }

      // Legacy field check for backward compatibility
      if (!userData.preferences.subscribed && userData.preferences.isSubscribed === undefined) {
        throw new Error('User is not subscribed to emails');
      }

      // Send email
      await this.sendEmailToUser({
        email: userData.email,
        displayName: userData.displayName,
        preferences: userData.preferences
      });

      return {
        success: true,
        message: `Email sent to ${userData.email}`,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error(`❌ Error in sendToUser:`, error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get scheduler status
   * @returns {Object} Scheduler status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      cronExpression: '* * * * *',
      description: 'Runs every minute',
      nextRun: this.cronJob ? 'Every minute at precise scheduled times' : 'Not scheduled',
      sentEmailsCount: this.sentEmails.size
    };
  }
}

// Create singleton instance
const emailScheduler = new EmailScheduler();

module.exports = emailScheduler;
