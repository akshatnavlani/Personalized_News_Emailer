const nodemailer = require('nodemailer');
const handlebars = require('handlebars');
const fs = require('fs').promises;
const path = require('path');
const preferenceSummaryService = require('./preferenceSummaryService');

/**
 * EmailService - Handles all email sending functionality
 * 
 * Uses Nodemailer with Gmail SMTP for sending emails
 * Supports HTML templates with Handlebars
 */
class EmailService {
  constructor() {
    this.transporter = null;
    this.templatesCache = new Map();
  }

  /**
   * Initialize email transporter with Gmail SMTP
   */
  async initialize() {
    if (this.transporter) {
      return; // Already initialized
    }

    try {
      // Debug: Check if environment variables are loaded
      console.log('🔍 Email Configuration Debug:');
      console.log('EMAIL_SERVICE:', process.env.EMAIL_SERVICE);
      console.log('EMAIL_USER:', process.env.EMAIL_USER);
      console.log('EMAIL_PASSWORD exists:', !!process.env.EMAIL_PASSWORD);
      console.log('EMAIL_PASSWORD length:', process.env.EMAIL_PASSWORD?.length);
      console.log('EMAIL_PASSWORD (first 4 chars):', process.env.EMAIL_PASSWORD?.substring(0, 4) + '...');

      const emailConfig = {
        host: 'smtp.gmail.com',
        port: 587,
        secure: false, // true for 465, false for other ports
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD
        },
        tls: {
          rejectUnauthorized: false
        }
      };

      console.log('📧 Creating transporter with config:', {
        host: emailConfig.host,
        port: emailConfig.port,
        secure: emailConfig.secure,
        user: emailConfig.auth.user
      });

      this.transporter = nodemailer.createTransport(emailConfig);

      // Verify connection
      console.log('🔄 Verifying SMTP connection...');
      await this.transporter.verify();
      console.log('✅ Email service initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize email service:', error.message);
      console.error('Full error:', error);
      throw new Error('Failed to initialize email service: ' + error.message);
    }
  }

  /**
   * Load and compile email template
   * @param {string} templateName - Name of the template file (without extension)
   * @returns {Promise<Function>} Compiled Handlebars template
   */
  async loadTemplate(templateName) {
    // Check cache first
    if (this.templatesCache.has(templateName)) {
      return this.templatesCache.get(templateName);
    }

    try {
      const templatePath = path.join(__dirname, '../templates', `${templateName}.hbs`);
      const templateContent = await fs.readFile(templatePath, 'utf-8');
      const compiledTemplate = handlebars.compile(templateContent);
      
      // Cache the compiled template
      this.templatesCache.set(templateName, compiledTemplate);
      
      return compiledTemplate;
    } catch (error) {
      console.error(`Error loading template ${templateName}:`, error);
      throw new Error(`Failed to load email template: ${templateName}`);
    }
  }

  /**
   * Send email with template
   * @param {Object} options - Email options
   * @param {string} options.to - Recipient email
   * @param {string} options.subject - Email subject
   * @param {string} options.template - Template name
   * @param {Object} options.data - Template data
   * @param {Object} options.headers - Optional custom email headers
   * @returns {Promise<Object>} Email send result
   */
  async sendEmail({ to, subject, template, data, headers = {} }) {
    await this.initialize();

    try {
      // Load and render template
      const templateFunction = await this.loadTemplate(template);
      const html = templateFunction(data);

      // Generate plain text version (strip HTML tags)
      const text = html.replace(/<[^>]*>/g, '');

      // Email options
      const mailOptions = {
        from: {
          name: process.env.FROM_NAME || 'News Emailer',
          address: process.env.FROM_EMAIL || process.env.EMAIL_USER
        },
        to,
        subject,
        html,
        text,
        headers: headers || {}
      };

      // Send email
      const info = await this.transporter.sendMail(mailOptions);
      
      console.log(`✅ Email sent to ${to}: ${info.messageId}`);
      
      return {
        success: true,
        messageId: info.messageId,
        recipient: to
      };
    } catch (error) {
      console.error(`❌ Failed to send email to ${to}:`, error);
      throw new Error(`Failed to send email: ${error.message}`);
    }
  }

  /**
   * Build the Handlebars context for the news digest template.
   * Shared by sendNewsDigest and renderDigestPreview so the preview is
   * exactly what the subscriber would receive.
   * @param {Object} user - { uid, email, displayName }
   * @param {Array} articles - Articles formatted by NewsAggregatorService
   * @param {Object} preferences - User preferences
   * @returns {Object} Template data
   */
  buildDigestData(user, articles, preferences) {
    // Validate required user fields
    if (!user.uid || !user.email) {
      throw new Error('User must have uid and email for sending digest');
    }

    return {
      userName: user.displayName || user.email.split('@')[0],
      userEmail: user.email,
      articles: articles.slice(0, 10), // Limit to 10 articles
      categories: preferences.categories || [],
      keywords: preferences.keywords || [],
      hasKeywords: Array.isArray(preferences.keywords) && preferences.keywords.length > 0,
      keywordCount: Array.isArray(preferences.keywords) ? preferences.keywords.length : 0,
      deliveryDate: new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      frequency: preferences.frequency || 'daily',
      preferenceSummary: preferenceSummaryService.generatePreferenceSummary(preferences),
      welcomeMessage: preferenceSummaryService.generateWelcomeMessage(preferences),
      preferenceFooter: preferenceSummaryService.generatePreferenceFooter(
        preferences,
        `${process.env.FRONTEND_URL}/preferences`
      ),
      unsubscribeUrl: `${process.env.BACKEND_URL || 'http://localhost:3000'}/api/user/unsubscribe/${user.uid}`,
      preferencesLink: `${process.env.FRONTEND_URL}/preferences`,
      // Names used by newsDigest.hbs
      preferencesUrl: `${process.env.FRONTEND_URL}/preferences`,
      viewMoreUrl: `${process.env.FRONTEND_URL}/news`,
      currentYear: new Date().getFullYear()
    };
  }

  /**
   * Render the digest to HTML without sending it (used by the web preview).
   * @returns {Promise<{subject: string, html: string}>}
   */
  async renderDigestPreview(user, articles, preferences) {
    const data = this.buildDigestData(user, articles, preferences);
    const template = await this.loadTemplate('newsDigest');
    return {
      subject: this.digestSubject(preferences),
      html: template(data)
    };
  }

  digestSubject(preferences) {
    return `📰 Your ${preferences.frequency === 'weekly' ? 'Weekly' : 'Daily'} News Digest`;
  }

  /**
   * Send news digest email
   * @param {Object} user - User information (must include uid, email, displayName)
   * @param {Array} articles - Articles to include
   * @param {Object} preferences - User preferences
   * @returns {Promise<Object>} Email send result
   */
  async sendNewsDigest(user, articles, preferences) {
    const data = this.buildDigestData(user, articles, preferences);

    // Add RFC 2369 List-Unsubscribe header (URL and email)
    // Add RFC 8058 List-Unsubscribe-Post header (one-click unsubscribe)
    const unsubscribeUrl = data.unsubscribeUrl;
    const headers = {
      'List-Unsubscribe': `<${unsubscribeUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
    };

    return this.sendEmail({
      to: user.email,
      subject: this.digestSubject(preferences),
      template: 'newsDigest',
      data,
      headers
    });
  }

  /**
   * Send welcome email to new subscriber
   * @param {Object} user - User information
   * @returns {Promise<Object>} Email send result
   */
  async sendWelcomeEmail(user) {
    const data = {
      userName: user.displayName || user.email.split('@')[0],
      userEmail: user.email,
      preferencesLink: `${process.env.FRONTEND_URL}/preferences`,
      newsLink: `${process.env.FRONTEND_URL}/news`,
      currentYear: new Date().getFullYear()
    };

    return this.sendEmail({
      to: user.email,
      subject: '🎉 Welcome to News Emailer!',
      template: 'welcome',
      data
    });
  }

  /**
   * Send subscription confirmation email
   * @param {Object} user - User information
   * @returns {Promise<Object>} Email send result
   */
  async sendSubscriptionConfirmation(user) {
    const data = {
      userName: user.displayName || user.email.split('@')[0],
      userEmail: user.email,
      preferencesLink: `${process.env.FRONTEND_URL}/preferences`,
      currentYear: new Date().getFullYear()
    };

    return this.sendEmail({
      to: user.email,
      subject: '✅ Subscription Confirmed',
      template: 'subscriptionConfirm',
      data
    });
  }

  /**
   * Send unsubscribe confirmation email
   * @param {Object} user - User information
   * @returns {Promise<Object>} Email send result
   */
  async sendUnsubscribeConfirmation(user) {
    const data = {
      userName: user.displayName || user.email.split('@')[0],
      userEmail: user.email,
      unsubscribeDate: new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      resubscribeUrl: `${process.env.FRONTEND_URL}/preferences`,
      feedbackUrl: `${process.env.FRONTEND_URL}/feedback`,
      currentYear: new Date().getFullYear()
    };

    return this.sendEmail({
      to: user.email,
      subject: '👋 Unsubscribed from News Emailer',
      template: 'unsubscribe',
      data
    });
  }

  /**
   * Send test email
   * @param {string} to - Recipient email
   * @returns {Promise<Object>} Email send result
   */
  async sendTestEmail(to) {
    const data = {
      testMessage: 'This is a test email from News Emailer service.',
      timestamp: new Date().toLocaleString(),
      currentYear: new Date().getFullYear()
    };

    return this.sendEmail({
      to,
      subject: '🧪 Test Email from News Emailer',
      template: 'test',
      data
    });
  }

  /**
   * Verify email service is working
   * @returns {Promise<boolean>} True if service is working
   */
  async verifyConnection() {
    try {
      await this.initialize();
      return true;
    } catch (error) {
      console.error('Email service verification failed:', error);
      return false;
    }
  }
}

// Export singleton instance
const emailService = new EmailService();
module.exports = emailService;
