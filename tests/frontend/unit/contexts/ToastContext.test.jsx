import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ToastProvider } from '../../../../src/frontend/src/contexts/ToastContext';
import { useToast } from '../../../../src/frontend/src/hooks/useToast';

// Test component to access toast context
const TestComponent = ({ onMount }) => {
  const toast = useToast();

  React.useEffect(() => {
    if (onMount) {
      onMount(toast);
    }
  }, [toast, onMount]);

  return <div>Test Component</div>;
};

describe('ToastContext', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('provides toast functions through context', () => {
    let capturedToast;

    render(
      <ToastProvider>
        <TestComponent onMount={(toast) => (capturedToast = toast)} />
      </ToastProvider>
    );

    expect(capturedToast).toBeDefined();
    expect(typeof capturedToast.addToast).toBe('function');
    expect(typeof capturedToast.removeToast).toBe('function');
  });

  it('adds toast with default duration', () => {
    let toastFunctions;

    render(
      <ToastProvider>
        <TestComponent onMount={(toast) => (toastFunctions = toast)} />
      </ToastProvider>
    );

    act(() => {
      toastFunctions.addToast('Test message', 'success');
    });

    expect(screen.getByText('Test message')).toBeInTheDocument();
  });

  it('adds toast with custom duration', () => {
    let toastFunctions;

    render(
      <ToastProvider>
        <TestComponent onMount={(toast) => (toastFunctions = toast)} />
      </ToastProvider>
    );

    act(() => {
      toastFunctions.addToast('Custom duration', 'info', 5000);
    });

    expect(screen.getByText('Custom duration')).toBeInTheDocument();
  });

  it('supports different toast types', () => {
    let toastFunctions;

    render(
      <ToastProvider>
        <TestComponent onMount={(toast) => (toastFunctions = toast)} />
      </ToastProvider>
    );

    act(() => {
      toastFunctions.addToast('Success message', 'success');
      toastFunctions.addToast('Error message', 'error');
      toastFunctions.addToast('Warning message', 'warning');
      toastFunctions.addToast('Info message', 'info');
    });

    expect(screen.getByText('Success message')).toBeInTheDocument();
    expect(screen.getByText('Error message')).toBeInTheDocument();
    expect(screen.getByText('Warning message')).toBeInTheDocument();
    expect(screen.getByText('Info message')).toBeInTheDocument();
  });

  it('auto-removes toast after duration', () => {
    let toastFunctions;

    render(
      <ToastProvider>
        <TestComponent onMount={(toast) => (toastFunctions = toast)} />
      </ToastProvider>
    );

    act(() => {
      toastFunctions.addToast('Auto remove', 'success', 3000);
    });

    expect(screen.getByText('Auto remove')).toBeInTheDocument();

    // Fast-forward time (duration + animation = 3000 + 300)
    act(() => {
      vi.advanceTimersByTime(3300);
    });

    expect(screen.queryByText('Auto remove')).not.toBeInTheDocument();
  });

  it('manually removes toast', () => {
    let toastFunctions;
    let toastId;

    render(
      <ToastProvider>
        <TestComponent
          onMount={(toast) => {
            toastFunctions = toast;
          }}
        />
      </ToastProvider>
    );

    act(() => {
      toastFunctions.addToast('Remove me', 'success');
    });

    // Get the toast element to find its ID
    const toastElement = screen.getByText('Remove me').closest('.toast');
    toastId = toastElement.dataset.toastId;

    act(() => {
      toastFunctions.removeToast(toastId);
    });

    // Should be removed immediately
    expect(screen.queryByText('Remove me')).not.toBeInTheDocument();
  });

  it('handles multiple toasts simultaneously', () => {
    let toastFunctions;

    render(
      <ToastProvider>
        <TestComponent onMount={(toast) => (toastFunctions = toast)} />
      </ToastProvider>
    );

    act(() => {
      toastFunctions.addToast('Toast 1', 'success');
      toastFunctions.addToast('Toast 2', 'error');
      toastFunctions.addToast('Toast 3', 'warning');
    });

    expect(screen.getByText('Toast 1')).toBeInTheDocument();
    expect(screen.getByText('Toast 2')).toBeInTheDocument();
    expect(screen.getByText('Toast 3')).toBeInTheDocument();
  });

  it('generates unique IDs for each toast', () => {
    let toastFunctions;

    render(
      <ToastProvider>
        <TestComponent onMount={(toast) => (toastFunctions = toast)} />
      </ToastProvider>
    );

    act(() => {
      toastFunctions.addToast('Toast 1', 'success');
      toastFunctions.addToast('Toast 2', 'success');
    });

    const toasts = document.querySelectorAll('.toast');
    const ids = Array.from(toasts).map((toast) => toast.dataset.toastId);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('clears timers when toast is manually removed', () => {
    let toastFunctions;

    render(
      <ToastProvider>
        <TestComponent onMount={(toast) => (toastFunctions = toast)} />
      </ToastProvider>
    );

    act(() => {
      toastFunctions.addToast('Manual remove', 'success', 5000);
    });

    const toastElement = screen.getByText('Manual remove').closest('.toast');
    const toastId = toastElement.dataset.toastId;

    // Manually remove before auto-remove timeout
    act(() => {
      toastFunctions.removeToast(toastId);
    });

    expect(screen.queryByText('Manual remove')).not.toBeInTheDocument();

    // Fast-forward past the original timeout
    act(() => {
      vi.advanceTimersByTime(5000);
    });

    // Should still not be present
    expect(screen.queryByText('Manual remove')).not.toBeInTheDocument();
  });

  it('throws error when useToast is used outside ToastProvider', () => {
    // Suppress error output for this test
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => {
      render(<TestComponent />);
    }).toThrow('useToast must be used within a ToastProvider');

    consoleError.mockRestore();
  });

  it('renders ToastContainer inside provider', () => {
    render(
      <ToastProvider>
        <div>Content</div>
      </ToastProvider>
    );

    const container = document.querySelector('.toast-container');
    expect(container).toBeInTheDocument();
  });
});
