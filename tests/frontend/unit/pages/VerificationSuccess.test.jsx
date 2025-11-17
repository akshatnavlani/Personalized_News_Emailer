import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import VerificationSuccess from '@/pages/VerificationSuccess';

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('VerificationSuccess', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  it('renders success message', () => {
    render(
      <MemoryRouter>
        <VerificationSuccess />
      </MemoryRouter>
    );

    expect(screen.getByText('Email Verified Successfully!')).toBeDefined();
    expect(screen.getByText(/Your email address has been verified/i)).toBeDefined();
  });

  it('shows countdown timer starting at 5 seconds', () => {
    render(
      <MemoryRouter>
        <VerificationSuccess />
      </MemoryRouter>
    );

    expect(screen.getByText(/Redirecting to login in 5 seconds/i)).toBeDefined();
  });

  it('updates countdown every second', () => {
    render(
      <MemoryRouter>
        <VerificationSuccess />
      </MemoryRouter>
    );

    expect(screen.getByText(/5 seconds/i)).toBeDefined();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText(/4 seconds/i)).toBeDefined();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText(/3 seconds/i)).toBeDefined();
  });

  it('navigates to login after 5 seconds', async () => {
    render(
      <MemoryRouter>
        <VerificationSuccess />
      </MemoryRouter>
    );

    // Fast-forward through time
    await act(async () => {
      vi.advanceTimersByTime(5000);
    });

    // Check that navigate was called
    expect(mockNavigate).toHaveBeenCalledWith('/login');
  });

  it('shows "Go to Login Now" button', () => {
    render(
      <MemoryRouter>
        <VerificationSuccess />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: /Go to Login Now/i })).toBeDefined();
  });

  it('navigates to login when button is clicked', async () => {
    render(
      <MemoryRouter>
        <VerificationSuccess />
      </MemoryRouter>
    );

    const loginButton = screen.getByRole('button', { name: /Go to Login Now/i });
    
    // Use fireEvent for immediate click without async delays
    await act(async () => {
      loginButton.click();
    });

    expect(mockNavigate).toHaveBeenCalledWith('/login');
  });

  it('renders success icon', () => {
    render(
      <MemoryRouter>
        <VerificationSuccess />
      </MemoryRouter>
    );

    // Check for SVG element
    const svg = document.querySelector('svg');
    expect(svg).toBeDefined();
    expect(svg).not.toBeNull();
  });
});
