import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm';
import * as authService from '@/services/authService';

// Mock the auth service
vi.mock('@/services/authService', () => ({
  resetPassword: vi.fn(),
  validateEmail: vi.fn(),
}));

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('ForgotPasswordForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authService.validateEmail.mockImplementation((email) => {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(email);
    });
  });

  it('renders the form correctly', () => {
    render(
      <MemoryRouter>
        <ForgotPasswordForm />
      </MemoryRouter>
    );

    expect(screen.getByText('Reset Password')).toBeDefined();
    expect(screen.getByText(/Enter your email address/i)).toBeDefined();
    expect(screen.getByPlaceholderText('you@example.com')).toBeDefined();
    expect(screen.getByRole('button', { name: /Send Reset Link/i })).toBeDefined();
    expect(screen.getByRole('button', { name: /Back to Login/i })).toBeDefined();
  });

  it('validates email is required', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ForgotPasswordForm />
      </MemoryRouter>
    );

    const submitButton = screen.getByRole('button', { name: /Send Reset Link/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Email is required')).toBeDefined();
    });

    expect(authService.resetPassword).not.toHaveBeenCalled();
  });

  it('validates email format', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ForgotPasswordForm />
      </MemoryRouter>
    );

    const emailInput = screen.getByPlaceholderText('you@example.com');
    const submitButton = screen.getByRole('button', { name: /Send Reset Link/i });

    // Type an email without @ or . to trigger format validation
    await user.type(emailInput, 'notanemail');
    
    // Blur the input to trigger validation
    await user.tab();
    
    await user.click(submitButton);

    // The form submission should be prevented - either by HTML5 or custom validation
    // So resetPassword should not be called
    expect(authService.resetPassword).not.toHaveBeenCalled();
  });

  it('submits form with valid email', async () => {
    const user = userEvent.setup();
    authService.resetPassword.mockResolvedValue();

    render(
      <MemoryRouter>
        <ForgotPasswordForm />
      </MemoryRouter>
    );

    const emailInput = screen.getByPlaceholderText('you@example.com');
    const submitButton = screen.getByRole('button', { name: /Send Reset Link/i });

    await user.type(emailInput, 'test@example.com');
    await user.click(submitButton);

    await waitFor(() => {
      expect(authService.resetPassword).toHaveBeenCalledWith('test@example.com');
    });
  });

  it('shows success message after successful submission', async () => {
    const user = userEvent.setup();
    authService.resetPassword.mockResolvedValue();

    render(
      <MemoryRouter>
        <ForgotPasswordForm />
      </MemoryRouter>
    );

    const emailInput = screen.getByPlaceholderText('you@example.com');
    const submitButton = screen.getByRole('button', { name: /Send Reset Link/i });

    await user.type(emailInput, 'test@example.com');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/Password reset email sent!/i)).toBeDefined();
    });
  });

  it('shows loading state during submission', async () => {
    const user = userEvent.setup();
    authService.resetPassword.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));

    render(
      <MemoryRouter>
        <ForgotPasswordForm />
      </MemoryRouter>
    );

    const emailInput = screen.getByPlaceholderText('you@example.com');
    const submitButton = screen.getByRole('button', { name: /Send Reset Link/i });

    await user.type(emailInput, 'test@example.com');
    await user.click(submitButton);

    // Button shows loading spinner and is disabled, but keeps original text
    expect(submitButton).toHaveAttribute('aria-busy', 'true');
    expect(submitButton.disabled).toBe(true);
  });

  it('handles user not found error', async () => {
    const user = userEvent.setup();
    authService.resetPassword.mockRejectedValue({ code: 'auth/user-not-found' });

    render(
      <MemoryRouter>
        <ForgotPasswordForm />
      </MemoryRouter>
    );

    const emailInput = screen.getByPlaceholderText('you@example.com');
    const submitButton = screen.getByRole('button', { name: /Send Reset Link/i });

    await user.type(emailInput, 'nonexistent@example.com');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('No account found with this email address')).toBeDefined();
    });
  });

  it('handles too many requests error', async () => {
    const user = userEvent.setup();
    authService.resetPassword.mockRejectedValue({ code: 'auth/too-many-requests' });

    render(
      <MemoryRouter>
        <ForgotPasswordForm />
      </MemoryRouter>
    );

    const emailInput = screen.getByPlaceholderText('you@example.com');
    const submitButton = screen.getByRole('button', { name: /Send Reset Link/i });

    await user.type(emailInput, 'test@example.com');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Too many requests. Please try again later')).toBeDefined();
    });
  });

  it('handles generic error', async () => {
    const user = userEvent.setup();
    authService.resetPassword.mockRejectedValue(new Error('Network error'));

    render(
      <MemoryRouter>
        <ForgotPasswordForm />
      </MemoryRouter>
    );

    const emailInput = screen.getByPlaceholderText('you@example.com');
    const submitButton = screen.getByRole('button', { name: /Send Reset Link/i });

    await user.type(emailInput, 'test@example.com');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Failed to send password reset email. Please try again')).toBeDefined();
    });
  });

  it('navigates back to login when Back button is clicked', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ForgotPasswordForm />
      </MemoryRouter>
    );

    const backButton = screen.getByRole('button', { name: /Back to Login/i });
    await user.click(backButton);

    expect(mockNavigate).toHaveBeenCalledWith('/login');
  });

  it('clears form after successful submission', async () => {
    const user = userEvent.setup();
    authService.resetPassword.mockResolvedValue();

    render(
      <MemoryRouter>
        <ForgotPasswordForm />
      </MemoryRouter>
    );

    const emailInput = screen.getByPlaceholderText('you@example.com');
    const submitButton = screen.getByRole('button', { name: /Send Reset Link/i });

    await user.type(emailInput, 'test@example.com');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/Password reset email sent!/i)).toBeDefined();
    });

    // Form should be hidden after success
    expect(screen.queryByPlaceholderText('you@example.com')).toBeNull();
  });
});
