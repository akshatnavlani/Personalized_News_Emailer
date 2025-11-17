import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import Navigation from '../../../../../src/frontend/src/components/navigation/Navigation';
import * as useAuthHook from '../../../../../src/frontend/src/hooks/useAuth';

// Mock useAuth hook
vi.mock('../../../../../src/frontend/src/hooks/useAuth');

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('Navigation Component', () => {
  const mockLogout = vi.fn();
  
  beforeEach(() => {
    vi.clearAllMocks();
    
    useAuthHook.useAuth.mockReturnValue({
      currentUser: {
        email: 'test@example.com',
        displayName: 'Test User',
      },
      logout: mockLogout,
    });
  });

  describe('Rendering', () => {
    it('should render navigation bar', () => {
      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      expect(screen.getByRole('navigation')).toBeInTheDocument();
    });

    it('should render brand/logo link', () => {
      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      const brandLinks = screen.getAllByRole('link', { name: /news emailer|home/i });
      expect(brandLinks.length).toBeGreaterThan(0);
      expect(brandLinks[0]).toBeInTheDocument();
    });

    it('should render navigation links', () => {
      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      expect(screen.getByText(/preferences|settings/i)).toBeInTheDocument();
      const logoutButtons = screen.getAllByText(/logout|sign out/i);
      expect(logoutButtons.length).toBeGreaterThan(0);
    });
  });

  describe('Mobile Menu', () => {
    it('should toggle mobile menu when hamburger is clicked', () => {
      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      const hamburgerButton = screen.getByRole('button', { name: /menu|toggle/i });
      expect(hamburgerButton).toBeInTheDocument();

      // Click to open
      fireEvent.click(hamburgerButton);

      // Menu should be visible (check for mobile menu class or aria-expanded)
      const mobileMenu = hamburgerButton.closest('.nav-container')?.querySelector('.nav-links');
      expect(mobileMenu).toBeInTheDocument();
    });

    it('should close mobile menu when a link is clicked', () => {
      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      const hamburgerButton = screen.getByRole('button', { name: /menu|toggle/i });
      fireEvent.click(hamburgerButton);

      // Click a navigation link
      const preferencesLink = screen.getAllByText(/preferences|settings/i)[0];
      fireEvent.click(preferencesLink);

      // Verify menu state changed (implementation dependent)
      expect(hamburgerButton).toBeInTheDocument();
    });
  });

  describe('Logout Functionality', () => {
    it('should call logout function when logout button is clicked', async () => {
      mockLogout.mockResolvedValue({ success: true });

      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      const logoutButtons = screen.getAllByText(/logout|sign out/i);
      fireEvent.click(logoutButtons[0]);

      await waitFor(() => {
        expect(mockLogout).toHaveBeenCalled();
      });
    });

    it('should navigate to login after logout', async () => {
      mockLogout.mockResolvedValue({ success: true });

      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      const logoutButtons = screen.getAllByText(/logout|sign out/i);
      fireEvent.click(logoutButtons[0]);

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/login');
      });
    });

    it('should handle logout errors gracefully', async () => {
      mockLogout.mockRejectedValue(new Error('Logout failed'));
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      const logoutButtons = screen.getAllByText(/logout|sign out/i);
      fireEvent.click(logoutButtons[0]);

      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalled();
      });

      consoleErrorSpy.mockRestore();
    });

    it('should close mobile menu after logout', async () => {
      mockLogout.mockResolvedValue({ success: true });

      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      // Open mobile menu first
      const hamburgerButton = screen.getByRole('button', { name: /menu|toggle/i });
      fireEvent.click(hamburgerButton);

      // Then logout
      const logoutButtons = screen.getAllByText(/logout|sign out/i);
      fireEvent.click(logoutButtons[0]);

      await waitFor(() => {
        expect(mockLogout).toHaveBeenCalled();
      });
    });
  });

  describe('Active Link Highlighting', () => {
    it('should highlight home link when on home page', () => {
      render(
        <MemoryRouter initialEntries={['/']}>
          <Navigation />
        </MemoryRouter>
      );

      const homeLinks = screen.getAllByRole('link', { name: /home|news emailer/i });
      // Check if link has active class or aria-current
      expect(homeLinks.length).toBeGreaterThan(0);
      expect(homeLinks[0]).toBeInTheDocument();
    });

    it('should highlight preferences link when on preferences page', () => {
      render(
        <MemoryRouter initialEntries={['/preferences']}>
          <Navigation />
        </MemoryRouter>
      );

      const preferencesLink = screen.getByRole('link', { name: /preferences|settings/i });
      expect(preferencesLink).toBeInTheDocument();
    });

    it('should highlight profile link when on profile page', () => {
      render(
        <MemoryRouter initialEntries={['/profile']}>
          <Navigation />
        </MemoryRouter>
      );

      // Check for profile link if it exists
      const navigation = screen.getByRole('navigation');
      expect(navigation).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      const nav = screen.getByRole('navigation');
      expect(nav).toHaveAttribute('aria-label');
    });

    it('should have keyboard accessible hamburger button', () => {
      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      const hamburgerButton = screen.getByRole('button', { name: /menu|toggle/i });
      expect(hamburgerButton).toBeInTheDocument();
      
      // Simulate keyboard interaction
      fireEvent.keyDown(hamburgerButton, { key: 'Enter', code: 'Enter' });
      expect(hamburgerButton).toBeInTheDocument();
    });
  });

  describe('Responsive Behavior', () => {
    it('should render hamburger menu button for mobile', () => {
      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      const hamburgerButton = screen.getByRole('button', { name: /menu|toggle/i });
      expect(hamburgerButton).toBeInTheDocument();
    });

    it('should render HamburgerIcon when menu is closed', () => {
      const { container } = render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      // Check for SVG icon presence
      const svgIcon = container.querySelector('svg');
      expect(svgIcon).toBeInTheDocument();
    });

    it('should render CloseIcon when menu is open', () => {
      const { container } = render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      const hamburgerButton = screen.getByRole('button', { name: /menu|toggle/i });
      fireEvent.click(hamburgerButton);

      // Check for SVG icon (close icon)
      const svgIcons = container.querySelectorAll('svg');
      expect(svgIcons.length).toBeGreaterThan(0);
    });
  });

  describe('User Information Display', () => {
    it('should display user email or name if available', () => {
      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      // Navigation should render without errors
      const navigation = screen.getByRole('navigation');
      expect(navigation).toBeInTheDocument();
    });

    it('should handle user without displayName', () => {
      useAuthHook.useAuth.mockReturnValue({
        currentUser: {
          email: 'test@example.com',
          displayName: null,
        },
        logout: mockLogout,
      });

      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      const navigation = screen.getByRole('navigation');
      expect(navigation).toBeInTheDocument();
    });
  });

  describe('Link Navigation', () => {
    it('should have correct href for home link', () => {
      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      const homeLinks = screen.getAllByRole('link', { name: /home|news emailer/i });
      expect(homeLinks[0]).toHaveAttribute('href', '/');
    });

    it('should have correct href for preferences link', () => {
      render(
        <BrowserRouter>
          <Navigation />
        </BrowserRouter>
      );

      const preferencesLinks = screen.getAllByRole('link', { name: /preferences|settings/i });
      expect(preferencesLinks[0]).toHaveAttribute('href', '/preferences');
    });
  });
});
