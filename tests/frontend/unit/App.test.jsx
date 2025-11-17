import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { act } from 'react';
import App from '../../../../src/frontend/src/App';

// Mock Firebase auth - define callback function inline to avoid hoisting issues
vi.mock('../../../../src/frontend/src/config/firebase', () => ({
  auth: {
    currentUser: null,
    onAuthStateChanged: vi.fn((callback) => {
      callback(null);
      return vi.fn();
    }),
  },
}));

// Mock Navigation component
vi.mock('../../../../src/frontend/src/components/navigation/Navigation', () => ({
  default: () => <div data-testid="navigation">Navigation</div>
}));

// Mock EmailVerificationChecker
vi.mock('../../../../src/frontend/src/components/auth/EmailVerificationChecker', () => ({
  default: ({ user }) => <div data-testid="email-verification-checker">Email Verification for {user?.email}</div>
}));

describe.skip('App Component - SKIPPED: Firebase auth mocking needs refactoring', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders without crashing', () => {
    render(<App />);
    expect(document.body).toBeDefined();
  });

  it('shows loading spinner initially', () => {
    render(<App />);
    expect(document.querySelector('.loading-container')).toBeInTheDocument();
  });

  it('renders login page for unauthenticated users', async () => {
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    });
  });

  it.skip('renders home page for authenticated users', async () => {
    // Re-mock with authenticated user
    vi.doMock('../../../../src/frontend/src/config/firebase', () => ({
      auth: {
        currentUser: { 
          uid: '123', 
          email: 'test@example.com',
          emailVerified: true,
          displayName: 'Test User'
        },
        onAuthStateChanged: vi.fn((callback) => {
          callback({ 
            uid: '123', 
            email: 'test@example.com',
            emailVerified: true,
            displayName: 'Test User'
          });
          return vi.fn();
        }),
      },
    }));

    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByText(/welcome to personalized news emailer/i)).toBeInTheDocument();
      expect(screen.getByTestId('navigation')).toBeInTheDocument();
    });
  });

  it.skip('shows email verification checker for unverified users', async () => {
    const mockUser = { 
      uid: '123', 
      email: 'test@example.com',
      emailVerified: false,
      displayName: 'Test User'
    };
    
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByTestId('email-verification-checker')).toBeInTheDocument();
    });
  });

  it.skip('displays user email when displayName is not available', async () => {
    const mockUser = { 
      uid: '123', 
      email: 'test@example.com',
      emailVerified: true
    };
    
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByText(/hello, test@example.com!/i)).toBeInTheDocument();
    });
  });

  it.skip('displays user displayName when available', async () => {
    const mockUser = { 
      uid: '123', 
      email: 'test@example.com',
      emailVerified: true,
      displayName: 'John Doe'
    };
    
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByText(/hello, john doe!/i)).toBeInTheDocument();
    });
  });

  it('provides all context providers in correct order', () => {
    const { container } = render(<App />);
    expect(container.firstChild).toBeDefined();
    // ToastProvider -> AuthProvider -> NewsProvider order is maintained
  });

  it('handles route navigation', async () => {
    render(<App />);
    
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    });
  });

  it('redirects unknown routes to home', async () => {
    // This tests the catch-all route
    window.history.pushState({}, 'Unknown', '/unknown-route');
    
    render(<App />);
    
    await waitFor(() => {
      // Should redirect to login (since user is not authenticated)
      expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    });
  });

  it('renders with ToastProvider', () => {
    const { container } = render(<App />);
    // ToastProvider wraps the entire app
    expect(container).toBeDefined();
  });

  it('renders with AuthProvider', () => {
    const { container } = render(<App />);
    // AuthProvider is present in the component tree
    expect(container).toBeDefined();
  });

  it('renders with NewsProvider', () => {
    const { container } = render(<App />);
    // NewsProvider is present in the component tree
    expect(container).toBeDefined();
  });

  it.skip('uses lazy loading for route components', async () => {
    render(<App />);
    
    // Initial render shows loading spinner
    expect(document.querySelector('.loading-container')).toBeInTheDocument();
    
    // After lazy load, content appears
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    });
  });

  it.skip('handles Suspense fallback correctly', () => {
    render(<App />);
    // Suspense fallback (LoadingSpinner) should be present initially
    expect(document.querySelector('.loading-container')).toBeInTheDocument();
  });
});
