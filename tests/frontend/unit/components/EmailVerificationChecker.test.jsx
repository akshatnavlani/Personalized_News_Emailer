import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EmailVerificationChecker from '@/components/auth/EmailVerificationChecker';
import * as authService from '@/services/authService';

// Mock the auth service
vi.mock('@/services/authService', () => ({
  resendVerificationEmail: vi.fn(),
}));

describe('EmailVerificationChecker', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('does not render if email is verified', () => {
    const verifiedUser = { email: 'test@example.com', emailVerified: true };
    
    const { container } = render(
      <EmailVerificationChecker user={verifiedUser} />
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders banner if email is not verified', () => {
    const unverifiedUser = { email: 'test@example.com', emailVerified: false };
    
    render(<EmailVerificationChecker user={unverifiedUser} />);

    expect(screen.getByText('Email Verification Required')).toBeDefined();
    expect(screen.getByText(/Please verify your email address/i)).toBeDefined();
    expect(screen.getByText(/test@example.com/i)).toBeDefined();
  });

  it('shows resend button', () => {
    const unverifiedUser = { email: 'test@example.com', emailVerified: false };
    
    render(<EmailVerificationChecker user={unverifiedUser} />);

    expect(screen.getByRole('button', { name: /Resend Email/i })).toBeDefined();
  });

  it('shows dismiss button when onClose is provided', () => {
    const unverifiedUser = { email: 'test@example.com', emailVerified: false };
    const mockOnClose = vi.fn();
    
    render(<EmailVerificationChecker user={unverifiedUser} onClose={mockOnClose} />);

    expect(screen.getByRole('button', { name: /Dismiss/i })).toBeDefined();
  });

  it('does not show dismiss button when onClose is not provided', () => {
    const unverifiedUser = { email: 'test@example.com', emailVerified: false };
    
    render(<EmailVerificationChecker user={unverifiedUser} />);

    expect(screen.queryByRole('button', { name: /Dismiss/i })).toBeNull();
  });

  it('calls resendVerificationEmail when resend button is clicked', async () => {
    const user = userEvent.setup();
    const unverifiedUser = { email: 'test@example.com', emailVerified: false };
    authService.resendVerificationEmail.mockResolvedValue();
    
    render(<EmailVerificationChecker user={unverifiedUser} />);

    const resendButton = screen.getByRole('button', { name: /Resend Email/i });
    await user.click(resendButton);

    await waitFor(() => {
      expect(authService.resendVerificationEmail).toHaveBeenCalled();
    });
  });

  it('shows success message after successful resend', async () => {
    const user = userEvent.setup();
    const unverifiedUser = { email: 'test@example.com', emailVerified: false };
    authService.resendVerificationEmail.mockResolvedValue();
    
    render(<EmailVerificationChecker user={unverifiedUser} />);

    const resendButton = screen.getByRole('button', { name: /Resend Email/i });
    await user.click(resendButton);

    await waitFor(() => {
      expect(screen.getByText(/Verification email sent!/i)).toBeDefined();
    });
  });

  it('shows loading state during resend', async () => {
    const user = userEvent.setup();
    const unverifiedUser = { email: 'test@example.com', emailVerified: false };
    authService.resendVerificationEmail.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));
    
    render(<EmailVerificationChecker user={unverifiedUser} />);

    const resendButton = screen.getByRole('button', { name: /Resend Email/i });
    await user.click(resendButton);

    expect(screen.getByText('Sending...')).toBeDefined();
    expect(resendButton.disabled).toBe(true);
  });

  it('changes button text to "Sent!" after successful resend', async () => {
    const user = userEvent.setup();
    const unverifiedUser = { email: 'test@example.com', emailVerified: false };
    authService.resendVerificationEmail.mockResolvedValue();
    
    render(<EmailVerificationChecker user={unverifiedUser} />);

    const resendButton = screen.getByRole('button', { name: /Resend Email/i });
    await user.click(resendButton);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Sent!/i })).toBeDefined();
    });
  });

  it('handles too many requests error', async () => {
    const user = userEvent.setup();
    const unverifiedUser = { email: 'test@example.com', emailVerified: false };
    authService.resendVerificationEmail.mockRejectedValue({ code: 'auth/too-many-requests' });
    
    render(<EmailVerificationChecker user={unverifiedUser} />);

    const resendButton = screen.getByRole('button', { name: /Resend Email/i });
    await user.click(resendButton);

    await waitFor(() => {
      expect(screen.getByText('Too many requests. Please try again later')).toBeDefined();
    });
  });

  it('handles generic error', async () => {
    const user = userEvent.setup();
    const unverifiedUser = { email: 'test@example.com', emailVerified: false };
    authService.resendVerificationEmail.mockRejectedValue(new Error('Network error'));
    
    render(<EmailVerificationChecker user={unverifiedUser} />);

    const resendButton = screen.getByRole('button', { name: /Resend Email/i });
    await user.click(resendButton);

    await waitFor(() => {
      expect(screen.getByText('Failed to send verification email. Please try again')).toBeDefined();
    });
  });

  it('calls onClose when dismiss button is clicked', async () => {
    const user = userEvent.setup();
    const unverifiedUser = { email: 'test@example.com', emailVerified: false };
    const mockOnClose = vi.fn();
    
    render(<EmailVerificationChecker user={unverifiedUser} onClose={mockOnClose} />);

    const dismissButton = screen.getByRole('button', { name: /Dismiss/i });
    await user.click(dismissButton);

    expect(mockOnClose).toHaveBeenCalled();
  });
});
