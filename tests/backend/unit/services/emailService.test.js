const emailService = require('../../../../src/backend/src/services/emailService');
const nodemailer = require('nodemailer');

// Mock nodemailer
jest.mock('nodemailer');

describe('EmailService - Unit Tests', () => {
  let mockTransporter;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Setup environment variables
    process.env.EMAIL_SERVICE = 'gmail';
    process.env.EMAIL_USER = 'test@example.com';
    process.env.EMAIL_PASSWORD = 'testpassword';
    process.env.FROM_EMAIL = 'test@example.com';
    process.env.FROM_NAME = 'Test Mailer';
    process.env.FRONTEND_URL = 'http://localhost:5173';

    // Setup mock transporter
    mockTransporter = {
      verify: jest.fn().mockResolvedValue(true),
      sendMail: jest.fn().mockResolvedValue({ messageId: 'test-message-id' })
    };

    nodemailer.createTransport.mockReturnValue(mockTransporter);
    
    // Reset the transporter in emailService
    emailService.transporter = null;
    emailService.templates = {};
  });

  afterEach(() => {
    // Clean up environment variables
    delete process.env.EMAIL_SERVICE;
    delete process.env.EMAIL_USER;
    delete process.env.EMAIL_PASSWORD;
    delete process.env.FROM_EMAIL;
    delete process.env.FROM_NAME;
    delete process.env.FRONTEND_URL;
  });

  describe('initialize', () => {
    test('should initialize transporter successfully', async () => {
      await emailService.initialize();
      
      expect(nodemailer.createTransport).toHaveBeenCalledWith(
        expect.objectContaining({
          host: 'smtp.gmail.com',
          port: 587,
          secure: false,
          auth: {
            user: 'test@example.com',
            pass: 'testpassword'
          }
        })
      );
      expect(mockTransporter.verify).toHaveBeenCalled();
    });

    test('should not reinitialize if already initialized', async () => {
      await emailService.initialize();
      jest.clearAllMocks();
      
      await emailService.initialize();
      
      expect(nodemailer.createTransport).not.toHaveBeenCalled();
    });

    test('should throw error if verification fails', async () => {
      mockTransporter.verify.mockRejectedValue(new Error('Connection failed'));
      
      await expect(emailService.initialize()).rejects.toThrow('Connection failed');
    });
  });

  describe('sendTestEmail', () => {
    test('should send test email successfully', async () => {
      await emailService.initialize();
      const result = await emailService.sendTestEmail('recipient@example.com');
      
      expect(mockTransporter.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'recipient@example.com',
          from: expect.objectContaining({
            name: 'Test Mailer',
            address: 'test@example.com'
          }),
          subject: expect.stringContaining('Test Email')
        })
      );
      expect(result).toMatchObject({ success: true, messageId: 'test-message-id' });
    });

    test('should handle send errors', async () => {
      await emailService.initialize();
      mockTransporter.sendMail.mockRejectedValue(new Error('Send failed'));
      
      await expect(emailService.sendTestEmail('bad@example.com')).rejects.toThrow('Send failed');
    });
  });

  describe('sendWelcomeEmail', () => {
    test('should send welcome email with user data', async () => {
      await emailService.initialize();
      const userData = {
        email: 'user@example.com',
        name: 'Test User'
      };
      
      const result = await emailService.sendWelcomeEmail(userData);
      
      expect(mockTransporter.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: expect.stringContaining('Welcome')
        })
      );
      expect(result).toMatchObject({ success: true, messageId: 'test-message-id' });
    });

    test('should handle missing user data', async () => {
      await emailService.initialize();
      
      await expect(emailService.sendWelcomeEmail(null)).rejects.toThrow();
    });
  });

  describe('sendNewsDigest', () => {
    test('should send news digest with articles', async () => {
      await emailService.initialize();
      const user = {
        uid: 'test-uid-123',
        email: 'user@example.com',
        displayName: 'Test User'
      };
      const articles = [
        {
          title: 'Test Article',
          description: 'Test description',
          link: 'https://example.com/article',
          category: 'technology',
          pubDate: new Date().toISOString()
        }
      ];
      
      const result = await emailService.sendNewsDigest(
        user,
        articles,
        { categories: ['technology'], deliveryTime: '09:00' }
      );
      
      expect(mockTransporter.sendMail).toHaveBeenCalled();
      expect(result).toMatchObject({ success: true, messageId: 'test-message-id' });
    });

    test('should handle empty articles array', async () => {
      await emailService.initialize();
      const user = {
        uid: 'test-uid-123',
        email: 'user@example.com',
        displayName: 'Test User'
      };
      
      const result = await emailService.sendNewsDigest(
        user,
        [],
        { categories: ['technology'], deliveryTime: '09:00' }
      );
      
      expect(result).toMatchObject({ success: true, messageId: 'test-message-id' });
    });

    test('should include List-Unsubscribe headers in news digest', async () => {
      await emailService.initialize();
      process.env.BACKEND_URL = 'http://localhost:3000';
      
      const user = {
        uid: 'test-uid-123',
        email: 'user@example.com',
        displayName: 'Test User',
        uid: 'test-uid-123'
      };
      
      const articles = [
        {
          title: 'Test Article',
          description: 'Test description',
          link: 'https://example.com/article',
          category: 'technology',
          pubDate: new Date().toISOString()
        }
      ];
      
      await emailService.sendNewsDigest(
        user,
        articles,
        { categories: ['technology'], deliveryTime: '09:00', frequency: 'daily' }
      );
      
      expect(mockTransporter.sendMail).toHaveBeenCalled();
      
      const mailOptions = mockTransporter.sendMail.mock.calls[0][0];
      expect(mailOptions.headers).toBeDefined();
      expect(mailOptions.headers['List-Unsubscribe']).toBe('<http://localhost:3000/api/user/unsubscribe/test-uid-123>');
      expect(mailOptions.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
      
      delete process.env.BACKEND_URL;
    });

    test('should support custom email headers', async () => {
      await emailService.initialize();
      
      const customHeaders = {
        'X-Custom-Header': 'test-value',
        'X-Priority': '1'
      };
      
      await emailService.sendEmail({
        to: 'test@example.com',
        subject: 'Test Subject',
        template: 'welcome',
        data: { userName: 'Test' },
        headers: customHeaders
      });
      
      const mailOptions = mockTransporter.sendMail.mock.calls[0][0];
      expect(mailOptions.headers).toBeDefined();
      expect(mailOptions.headers['X-Custom-Header']).toBe('test-value');
      expect(mailOptions.headers['X-Priority']).toBe('1');
    });
  });

  describe('verifyConnection', () => {
    test('should verify connection successfully', async () => {
      const result = await emailService.verifyConnection();
      
      expect(result).toBe(true);
      expect(mockTransporter.verify).toHaveBeenCalled();
    });

    test('should return false on verification failure', async () => {
      mockTransporter.verify.mockRejectedValue(new Error('Verification failed'));
      
      // Reset transporter to force re-initialization
      emailService.transporter = null;
      
      const result = await emailService.verifyConnection();
      
      expect(result).toBe(false);
    });
  });
});
