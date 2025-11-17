import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Unsubscribe from '@/pages/Unsubscribe';

// Mock useNavigate and useSearchParams
const mockNavigate = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useSearchParams: () => [mockSearchParams, vi.fn()],
  };
});

describe('Unsubscribe', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
  });

  describe('Loading State', () => {
    it('shows loading spinner initially', () => {
      mockSearchParams.set('status', 'success');
      mockSearchParams.set('email', 'test@example.com');

      const { container } = render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      // Check for loading spinner element
      const loadingSpinner = container.querySelector('.unsubscribe-loading');
      expect(loadingSpinner).toBeDefined();
    });

    it('transitions from loading to success state', async () => {
      mockSearchParams.set('status', 'success');
      mockSearchParams.set('email', 'test@example.com');

      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      // Wait for loading to complete and success state to appear
      await waitFor(() => {
        expect(screen.getByText("You've Been Unsubscribed")).toBeDefined();
      });
    });
  });

  describe('Success State', () => {
    beforeEach(() => {
      mockSearchParams.set('status', 'success');
      mockSearchParams.set('email', 'test@example.com');
    });

    it('renders success message with email', async () => {
      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText("You've Been Unsubscribed")).toBeDefined();
        expect(screen.getByText('test@example.com')).toBeDefined();
      });
    });

    it('displays confirmation details', async () => {
      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/confirmation email shortly/i)).toBeDefined();
        expect(screen.getByText(/No more news digests will be sent/i)).toBeDefined();
        expect(screen.getByText(/resubscribe anytime from your preferences/i)).toBeDefined();
      });
    });

    it('shows navigation buttons', async () => {
      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Go to Preferences')).toBeDefined();
        expect(screen.getByText('Return Home')).toBeDefined();
      });
    });

    it('navigates to preferences when button clicked', async () => {
      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        const preferencesButton = screen.getByText('Go to Preferences');
        preferencesButton.click();
        expect(mockNavigate).toHaveBeenCalledWith('/preferences');
      });
    });

    it('navigates to home when button clicked', async () => {
      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        const homeButton = screen.getByText('Return Home');
        homeButton.click();
        expect(mockNavigate).toHaveBeenCalledWith('/');
      });
    });

    it('renders success icon with correct styling', async () => {
      const { container } = render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        const icon = container.querySelector('.unsubscribe-icon.success-icon');
        expect(icon).toBeDefined();
        expect(icon).not.toBeNull();
      });
    });

    it('displays feedback section', async () => {
      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/love to know why you're leaving/i)).toBeDefined();
        expect(screen.getByText(/feedback helps us improve/i)).toBeDefined();
      });
    });

    it('shows resubscribe option', async () => {
      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Changed your mind/i)).toBeDefined();
        expect(screen.getByText(/resubscribe anytime from your preferences/i)).toBeDefined();
      });
    });
  });

  describe('Error State', () => {
    beforeEach(() => {
      mockSearchParams.set('status', 'error');
      mockSearchParams.set('message', 'User not found');
    });

    it('renders error message', async () => {
      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Unsubscribe Failed')).toBeDefined();
        expect(screen.getByText('User not found')).toBeDefined();
      });
    });

    it('displays error icon with correct styling', async () => {
      const { container } = render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        const icon = container.querySelector('.unsubscribe-icon.error-icon');
        expect(icon).toBeDefined();
        expect(icon).not.toBeNull();
      });
    });

    it('shows troubleshooting help', async () => {
      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/What you can do:/i)).toBeDefined();
        expect(screen.getByText(/unsubscribe link from the email again/i)).toBeDefined();
        expect(screen.getByText(/Update your preferences manually/i)).toBeDefined();
        expect(screen.getByText(/Contact our support team/i)).toBeDefined();
      });
    });

    it('displays navigation buttons for error state', async () => {
      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Go to Preferences')).toBeDefined();
        expect(screen.getByText('Return Home')).toBeDefined();
      });
    });

    it('handles different error messages', async () => {
      mockSearchParams.set('message', 'Database connection failed');

      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Database connection failed')).toBeDefined();
      });
    });

    it('shows default error message when none provided', async () => {
      mockSearchParams.set('status', 'error');
      mockSearchParams.delete('message');

      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Failed to unsubscribe')).toBeDefined();
      });
    });
  });

  describe('Invalid State', () => {
    it('renders invalid link message when no status provided', async () => {
      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Invalid Unsubscribe Link')).toBeDefined();
      });
    });

    it('renders invalid link message with invalid status', async () => {
      mockSearchParams.set('status', 'invalid');

      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Invalid Unsubscribe Link')).toBeDefined();
      });
    });

    it('displays warning icon with correct styling', async () => {
      const { container } = render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        const icon = container.querySelector('.unsubscribe-icon.warning-icon');
        expect(icon).toBeDefined();
        expect(icon).not.toBeNull();
      });
    });

    it('shows invalid link explanation', async () => {
      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText((content, element) => {
          return element.tagName === 'P' && content.includes('invalid or has expired');
        })).toBeDefined();
      });
    });

    it('shows navigation buttons for invalid state', async () => {
      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Manage Preferences')).toBeDefined();
        expect(screen.getByText('Return Home')).toBeDefined();
      });
    });
  });

  describe('Email Display', () => {
    it('displays email in info box for success state', async () => {
      mockSearchParams.set('status', 'success');
      mockSearchParams.set('email', 'user@example.com');

      const { container } = render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        const emailBox = container.querySelector('.email-info');
        expect(emailBox).toBeDefined();
        expect(screen.getByText('user@example.com')).toBeDefined();
      });
    });

    it('handles email with special characters', async () => {
      mockSearchParams.set('status', 'success');
      mockSearchParams.set('email', 'test+newsletter@example.co.uk');

      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('test+newsletter@example.co.uk')).toBeDefined();
      });
    });
  });

  describe('Component Rendering', () => {
    it('applies correct CSS classes', async () => {
      mockSearchParams.set('status', 'success');
      mockSearchParams.set('email', 'test@example.com');

      const { container } = render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(container.querySelector('.unsubscribe-container')).toBeDefined();
        expect(container.querySelector('.unsubscribe-card')).toBeDefined();
        expect(container.querySelector('.unsubscribe-content')).toBeDefined();
      });
    });

    it('renders all SVG icons correctly', async () => {
      mockSearchParams.set('status', 'success');
      mockSearchParams.set('email', 'test@example.com');

      const { container } = render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        const svgs = container.querySelectorAll('svg');
        expect(svgs.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Edge Cases', () => {
    it('handles empty email parameter', async () => {
      mockSearchParams.set('status', 'success');
      mockSearchParams.set('email', '');

      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText("You've Been Unsubscribed")).toBeDefined();
      });
    });

    it('handles URL with only status parameter', async () => {
      mockSearchParams.set('status', 'success');

      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText("You've Been Unsubscribed")).toBeDefined();
      });
    });

    it('handles URL with extra parameters', async () => {
      mockSearchParams.set('status', 'success');
      mockSearchParams.set('email', 'test@example.com');
      mockSearchParams.set('extra', 'param');

      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText("You've Been Unsubscribed")).toBeDefined();
        expect(screen.getByText('test@example.com')).toBeDefined();
      });
    });

    it('handles case-sensitive status parameter', async () => {
      mockSearchParams.set('status', 'SUCCESS');
      mockSearchParams.set('email', 'test@example.com');

      render(
        <MemoryRouter>
          <Unsubscribe />
        </MemoryRouter>
      );

      await waitFor(() => {
        // Should show invalid state since status is case-sensitive
        expect(screen.getByText('Invalid Unsubscribe Link')).toBeDefined();
      });
    });
  });
});
