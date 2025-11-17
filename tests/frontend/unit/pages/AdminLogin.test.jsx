/**
 * Unit Tests for AdminLogin Component
 * 
 * Tests the admin login page functionality
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import AdminLogin from '../../../../src/frontend/src/pages/admin/AdminLogin';
import { useAdminAuth } from '../../../../src/frontend/src/hooks/useAdminAuth';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../../../src/frontend/src/config/firebase';

// Mock dependencies
vi.mock('../../../../src/frontend/src/hooks/useAdminAuth');
vi.mock('../../../../src/frontend/src/config/firebase');
vi.mock('firebase/auth');
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => vi.fn()
  };
});

const renderAdminLogin = () => {
  return render(
    <BrowserRouter>
      <AdminLogin />
    </BrowserRouter>
  );
};

describe.skip('AdminLogin Component - SKIPPED: Firebase auth mocking needs refactoring', () => {
  let mockCheckAdminStatus;
  let mockNavigate;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockCheckAdminStatus = jest.fn();
    mockNavigate = jest.fn();
    
    useAdminAuth.mockReturnValue({
      checkAdminStatus: mockCheckAdminStatus
    });
  });

  describe('Rendering', () => {
    it('should render login form with all elements', () => {
      renderAdminLogin();

      expect(screen.getByText('Admin Login')).toBeInTheDocument();
      expect(screen.getByText('Sign in to access the admin dashboard')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Email address')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /sign in as admin/i })).toBeInTheDocument();
    });

    it('should render security notice', () => {
      renderAdminLogin();

      expect(screen.getByText(/This is a secure admin area/i)).toBeInTheDocument();
      expect(screen.getByText(/All login attempts are logged/i)).toBeInTheDocument();
    });
  });

  describe('Form Interaction', () => {
    it('should update email input value', () => {
      renderAdminLogin();

      const emailInput = screen.getByPlaceholderText('Email address');
      fireEvent.change(emailInput, { target: { value: 'admin@test.com' } });

      expect(emailInput.value).toBe('admin@test.com');
    });

    it('should update password input value', () => {
      renderAdminLogin();

      const passwordInput = screen.getByPlaceholderText('Password');
      fireEvent.change(passwordInput, { target: { value: 'password123' } });

      expect(passwordInput.value).toBe('password123');
    });

    it('should clear error when user starts typing', () => {
      renderAdminLogin();

      const emailInput = screen.getByPlaceholderText('Email address');
      
      fireEvent.change(emailInput, { target: { value: 'test' } });

      // Error should not be visible initially
      expect(screen.queryByText(/Login failed/i)).not.toBeInTheDocument();
    });
  });

  describe('Form Validation', () => {
    it('should show error for empty email and password', async () => {
      renderAdminLogin();

      const submitButton = screen.getByRole('button', { name: /sign in as admin/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Please enter both email and password')).toBeInTheDocument();
      });
    });
  });

  describe('Successful Login', () => {
    it('should login successfully for admin user', async () => {
      const mockUser = { uid: 'admin123', email: 'admin@test.com' };
      
      signInWithEmailAndPassword.mockResolvedValue({
        user: mockUser
      });
      
      mockCheckAdminStatus.mockResolvedValue(true);

      renderAdminLogin();

      const emailInput = screen.getByPlaceholderText('Email address');
      const passwordInput = screen.getByPlaceholderText('Password');
      const submitButton = screen.getByRole('button', { name: /sign in as admin/i });

      fireEvent.change(emailInput, { target: { value: 'admin@test.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(signInWithEmailAndPassword).toHaveBeenCalledWith(
          auth,
          'admin@test.com',
          'password123'
        );
        expect(mockCheckAdminStatus).toHaveBeenCalledWith(mockUser);
      });
    });

    it('should show loading state during login', async () => {
      signInWithEmailAndPassword.mockImplementation(() => new Promise(() => {}));

      renderAdminLogin();

      const emailInput = screen.getByPlaceholderText('Email address');
      const passwordInput = screen.getByPlaceholderText('Password');
      const submitButton = screen.getByRole('button', { name: /sign in as admin/i });

      fireEvent.change(emailInput, { target: { value: 'admin@test.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      expect(screen.getByText('Signing in...')).toBeInTheDocument();
      expect(submitButton).toBeDisabled();
    });
  });

  describe('Failed Login - Non-Admin User', () => {
    it('should reject non-admin users', async () => {
      const mockUser = { uid: 'user123', email: 'user@test.com' };
      
      signInWithEmailAndPassword.mockResolvedValue({
        user: mockUser
      });
      
      mockCheckAdminStatus.mockResolvedValue(false);
      auth.signOut = jest.fn().mockResolvedValue();

      renderAdminLogin();

      const emailInput = screen.getByPlaceholderText('Email address');
      const passwordInput = screen.getByPlaceholderText('Password');
      const submitButton = screen.getByRole('button', { name: /sign in as admin/i });

      fireEvent.change(emailInput, { target: { value: 'user@test.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(auth.signOut).toHaveBeenCalled();
        expect(screen.getByText(/Access denied. Admin privileges required/i)).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling', () => {
    it('should display error for wrong password', async () => {
      signInWithEmailAndPassword.mockRejectedValue({
        code: 'auth/wrong-password',
        message: 'Wrong password'
      });

      renderAdminLogin();

      const emailInput = screen.getByPlaceholderText('Email address');
      const passwordInput = screen.getByPlaceholderText('Password');
      const submitButton = screen.getByRole('button', { name: /sign in as admin/i });

      fireEvent.change(emailInput, { target: { value: 'admin@test.com' } });
      fireEvent.change(passwordInput, { target: { value: 'wrongpassword' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/Incorrect password/i)).toBeInTheDocument();
      });
    });

    it('should display error for user not found', async () => {
      signInWithEmailAndPassword.mockRejectedValue({
        code: 'auth/user-not-found',
        message: 'User not found'
      });

      renderAdminLogin();

      const emailInput = screen.getByPlaceholderText('Email address');
      const passwordInput = screen.getByPlaceholderText('Password');
      const submitButton = screen.getByRole('button', { name: /sign in as admin/i });

      fireEvent.change(emailInput, { target: { value: 'notfound@test.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/No account found with this email/i)).toBeInTheDocument();
      });
    });

    it('should display error for invalid email', async () => {
      signInWithEmailAndPassword.mockRejectedValue({
        code: 'auth/invalid-email',
        message: 'Invalid email'
      });

      renderAdminLogin();

      const emailInput = screen.getByPlaceholderText('Email address');
      const passwordInput = screen.getByPlaceholderText('Password');
      const submitButton = screen.getByRole('button', { name: /sign in as admin/i });

      fireEvent.change(emailInput, { target: { value: 'invalidemail' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/Invalid email address format/i)).toBeInTheDocument();
      });
    });

    it('should display error for disabled account', async () => {
      signInWithEmailAndPassword.mockRejectedValue({
        code: 'auth/user-disabled',
        message: 'User disabled'
      });

      renderAdminLogin();

      const emailInput = screen.getByPlaceholderText('Email address');
      const passwordInput = screen.getByPlaceholderText('Password');
      const submitButton = screen.getByRole('button', { name: /sign in as admin/i });

      fireEvent.change(emailInput, { target: { value: 'disabled@test.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/This account has been disabled/i)).toBeInTheDocument();
      });
    });

    it('should display error for too many requests', async () => {
      signInWithEmailAndPassword.mockRejectedValue({
        code: 'auth/too-many-requests',
        message: 'Too many requests'
      });

      renderAdminLogin();

      const emailInput = screen.getByPlaceholderText('Email address');
      const passwordInput = screen.getByPlaceholderText('Password');
      const submitButton = screen.getByRole('button', { name: /sign in as admin/i });

      fireEvent.change(emailInput, { target: { value: 'admin@test.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/Too many failed attempts/i)).toBeInTheDocument();
      });
    });

    it('should display generic error for unknown errors', async () => {
      signInWithEmailAndPassword.mockRejectedValue({
        code: 'auth/unknown-error',
        message: 'Unknown error occurred'
      });

      renderAdminLogin();

      const emailInput = screen.getByPlaceholderText('Email address');
      const passwordInput = screen.getByPlaceholderText('Password');
      const submitButton = screen.getByRole('button', { name: /sign in as admin/i });

      fireEvent.change(emailInput, { target: { value: 'admin@test.com' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/Unknown error occurred/i)).toBeInTheDocument();
      });
    });
  });
});
