const request = require('supertest');
const express = require('express');
const userRoutes = require('../../../../src/backend/src/routes/userRoutes');
const preferencesService = require('../../../../src/backend/src/services/preferencesService');
const emailService = require('../../../../src/backend/src/services/emailService');

// Mock the services
jest.mock('../../../../src/backend/src/services/preferencesService');
jest.mock('../../../../src/backend/src/services/emailService');

describe('GET /api/user/unsubscribe/:uid - One-Click Unsubscribe', () => {
  let app;
  
  beforeEach(() => {
    // Create Express app for testing
    app = express();
    app.use(express.json());
    app.use('/api/user', userRoutes);
    
    // Set environment variables
    process.env.FRONTEND_URL = 'http://localhost:5173';
    process.env.BACKEND_URL = 'http://localhost:3000';
    
    // Clear all mocks
    jest.clearAllMocks();
    
    // Mock emailService.sendUnsubscribeConfirmation to return a resolved promise
    emailService.sendUnsubscribeConfirmation = jest.fn().mockResolvedValue({
      success: true,
      messageId: 'test-message-id'
    });
  });
  
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Success Cases', () => {
    it('should unsubscribe user and redirect to frontend with success', async () => {
      const mockPreferences = {
        uid: 'test-uid-123',
        email: 'user@example.com',
        displayName: 'Test User',
        isSubscribed: true,
        categories: ['technology'],
        frequency: 'daily'
      };
      
      const mockUpdatedPreferences = {
        ...mockPreferences,
        isSubscribed: false
      };
      
      preferencesService.getUserPreferences.mockResolvedValue(mockPreferences);
      preferencesService.unsubscribeUser.mockResolvedValue(mockUpdatedPreferences);
      
      const response = await request(app)
        .get('/api/user/unsubscribe/test-uid-123')
        .expect(302); // Redirect
      
      // Verify redirect URL
      expect(response.headers.location).toContain('http://localhost:5173/unsubscribe');
      expect(response.headers.location).toContain('status=success');
      expect(response.headers.location).toContain('email=user%40example.com');
      
      // Verify service calls
      expect(preferencesService.getUserPreferences).toHaveBeenCalledWith('test-uid-123');
      expect(preferencesService.unsubscribeUser).toHaveBeenCalledWith('test-uid-123');
      expect(emailService.sendUnsubscribeConfirmation).toHaveBeenCalledWith({
        uid: 'test-uid-123',
        email: 'user@example.com',
        displayName: 'Test User'
      });
    });
    
    it('should handle missing email gracefully', async () => {
      const mockPreferences = {
        uid: 'test-uid-123',
        displayName: 'Test User',
        isSubscribed: true
      };
      
      preferencesService.getUserPreferences.mockResolvedValue(mockPreferences);
      preferencesService.unsubscribeUser.mockResolvedValue({
        ...mockPreferences,
        isSubscribed: false
      });
      
      const response = await request(app)
        .get('/api/user/unsubscribe/test-uid-123')
        .expect(302);
      
      expect(response.headers.location).toContain('status=success');
      expect(emailService.sendUnsubscribeConfirmation).toHaveBeenCalledWith({
        uid: 'test-uid-123',
        email: 'user@example.com',
        displayName: 'Test User'
      });
    });
  });

  describe('Error Cases', () => {
    it('should redirect with error when uid is missing', async () => {
      const response = await request(app)
        .get('/api/user/unsubscribe/')
        .expect(404); // Route not found
    });
    
    it('should redirect with error when user not found', async () => {
      preferencesService.getUserPreferences.mockResolvedValue(null);
      
      const response = await request(app)
        .get('/api/user/unsubscribe/nonexistent-uid')
        .expect(302);
      
      expect(response.headers.location).toContain('status=error');
      expect(response.headers.location).toContain('message=User+not+found');
      expect(preferencesService.unsubscribeUser).not.toHaveBeenCalled();
    });
    
    it('should redirect with error when unsubscribe fails', async () => {
      preferencesService.getUserPreferences.mockResolvedValue({
        uid: 'test-uid',
        email: 'user@example.com',
        isSubscribed: true
      });
      preferencesService.unsubscribeUser.mockRejectedValue(new Error('Database error'));
      
      const response = await request(app)
        .get('/api/user/unsubscribe/test-uid')
        .expect(302);
      
      expect(response.headers.location).toContain('status=error');
      expect(response.headers.location).toContain('message=Failed+to+unsubscribe');
    });
    
    it('should still redirect on success even if confirmation email fails', async () => {
      const mockPreferences = {
        uid: 'test-uid',
        email: 'user@example.com',
        isSubscribed: true
      };
      
      preferencesService.getUserPreferences.mockResolvedValue(mockPreferences);
      preferencesService.unsubscribeUser.mockResolvedValue({
        ...mockPreferences,
        isSubscribed: false
      });
      emailService.sendUnsubscribeConfirmation.mockRejectedValue(new Error('Email failed'));
      
      const response = await request(app)
        .get('/api/user/unsubscribe/test-uid')
        .expect(302);
      
      // Should still redirect with success
      expect(response.headers.location).toContain('status=success');
    });
  });

  describe('DELETE /api/user/unsubscribe/:uid - API Endpoint', () => {
    it('should unsubscribe via DELETE method', async () => {
      const mockUpdatedPreferences = {
        uid: 'test-uid',
        isSubscribed: false,
        categories: ['technology']
      };
      
      preferencesService.unsubscribeUser.mockResolvedValue(mockUpdatedPreferences);
      
      const response = await request(app)
        .delete('/api/user/unsubscribe/test-uid')
        .expect(200);
      
      expect(response.body).toEqual({
        success: true,
        message: 'Successfully unsubscribed from email service',
        data: mockUpdatedPreferences
      });
      
      expect(preferencesService.unsubscribeUser).toHaveBeenCalledWith('test-uid');
    });
    
    it('should return 400 when uid is missing in DELETE', async () => {
      const response = await request(app)
        .delete('/api/user/unsubscribe/')
        .expect(404); // Route not found since uid is part of path
    });
    
    it('should return 404 when user not found in DELETE', async () => {
      preferencesService.unsubscribeUser.mockRejectedValue(new Error('User preferences not found'));
      
      const response = await request(app)
        .delete('/api/user/unsubscribe/nonexistent-uid')
        .expect(404);
      
      expect(response.body).toEqual({
        success: false,
        error: 'User preferences not found'
      });
    });
    
    it('should return 500 on internal error in DELETE', async () => {
      preferencesService.unsubscribeUser.mockRejectedValue(new Error('Database error'));
      
      const response = await request(app)
        .delete('/api/user/unsubscribe/test-uid')
        .expect(500);
      
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeTruthy();
    });
  });
});
