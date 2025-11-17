import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import Toast from '../../../../../src/frontend/src/components/ui/Toast';

describe('Toast Component', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders toast with message', () => {
    render(
      <Toast
        id="1"
        message="Test message"
        type="success"
        onClose={() => {}}
      />
    );

    expect(screen.getByText('Test message')).toBeInTheDocument();
  });

  it('renders success toast with correct styling', () => {
    render(
      <Toast
        id="1"
        message="Success"
        type="success"
        onClose={() => {}}
      />
    );

    const toast = screen.getByText('Success').closest('.toast');
    expect(toast).toHaveClass('toast-success');
  });

  it('renders error toast with correct styling', () => {
    render(
      <Toast
        id="1"
        message="Error"
        type="error"
        onClose={() => {}}
      />
    );

    const toast = screen.getByText('Error').closest('.toast');
    expect(toast).toHaveClass('toast-error');
  });

  it('renders warning toast with correct styling', () => {
    render(
      <Toast
        id="1"
        message="Warning"
        type="warning"
        onClose={() => {}}
      />
    );

    const toast = screen.getByText('Warning').closest('.toast');
    expect(toast).toHaveClass('toast-warning');
  });

  it('renders info toast with correct styling', () => {
    render(
      <Toast
        id="1"
        message="Info"
        type="info"
        onClose={() => {}}
      />
    );

    const toast = screen.getByText('Info').closest('.toast');
    expect(toast).toHaveClass('toast-info');
  });

  it('displays close button', () => {
    render(
      <Toast
        id="1"
        message="Test"
        type="success"
        onClose={() => {}}
      />
    );

    const closeButton = screen.getByRole('button', { name: /close/i });
    expect(closeButton).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    const onCloseMock = vi.fn();

    render(
      <Toast
        id="1"
        message="Test"
        type="success"
        onClose={onCloseMock}
      />
    );

    const closeButton = screen.getByRole('button', { name: /close/i });
    fireEvent.click(closeButton);

    // Advance timer for animation (300ms)
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onCloseMock).toHaveBeenCalledWith('1');
  });

  it('auto-closes after default duration', async () => {
    const onCloseMock = vi.fn();

    render(
      <Toast
        id="1"
        message="Test"
        type="success"
        onClose={onCloseMock}
      />
    );

    // Fast-forward default duration (3000ms) + animation (300ms)
    act(() => {
      vi.advanceTimersByTime(3300);
    });

    expect(onCloseMock).toHaveBeenCalledWith('1');
  });

  it('auto-closes after custom duration', async () => {
    const onCloseMock = vi.fn();

    render(
      <Toast
        id="1"
        message="Test"
        type="success"
        onClose={onCloseMock}
        duration={5000}
      />
    );

    // Should not close before duration
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(onCloseMock).not.toHaveBeenCalled();

    // Should close after duration + animation (5000 + 300 = 5300, we already advanced 4000)
    act(() => {
      vi.advanceTimersByTime(1300);
    });
    
    expect(onCloseMock).toHaveBeenCalledWith('1');
  });

  it('does not auto-close when duration is 0', () => {
    const onCloseMock = vi.fn();

    render(
      <Toast
        id="1"
        message="Test"
        type="success"
        onClose={onCloseMock}
        duration={0}
      />
    );

    // Fast-forward a long time
    vi.advanceTimersByTime(10000);

    // Should not have closed
    expect(onCloseMock).not.toHaveBeenCalled();
  });

  it('displays success icon', () => {
    render(
      <Toast
        id="1"
        message="Success"
        type="success"
        onClose={() => {}}
      />
    );

    const icon = document.querySelector('.toast-icon');
    expect(icon).toBeInTheDocument();
    expect(icon.textContent).toContain('✓');
  });

  it('displays error icon', () => {
    render(
      <Toast
        id="1"
        message="Error"
        type="error"
        onClose={() => {}}
      />
    );

    const icon = document.querySelector('.toast-icon');
    expect(icon).toBeInTheDocument();
    expect(icon.textContent).toContain('✕');
  });

  it('displays warning icon', () => {
    render(
      <Toast
        id="1"
        message="Warning"
        type="warning"
        onClose={() => {}}
      />
    );

    const icon = document.querySelector('.toast-icon');
    expect(icon).toBeInTheDocument();
    expect(icon.textContent).toContain('⚠');
  });

  it('displays info icon', () => {
    render(
      <Toast
        id="1"
        message="Info"
        type="info"
        onClose={() => {}}
      />
    );

    const icon = document.querySelector('.toast-icon');
    expect(icon).toBeInTheDocument();
    expect(icon.textContent).toContain('ℹ');
  });

  it('clears timeout when component unmounts', () => {
    const onCloseMock = vi.fn();
    const clearTimeoutSpy = vi.spyOn(global, 'clearTimeout');

    const { unmount } = render(
      <Toast
        id="1"
        message="Test"
        type="success"
        onClose={onCloseMock}
        duration={3000}
      />
    );

    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
    clearTimeoutSpy.mockRestore();
  });

  it('applies exit animation on close', () => {
    render(
      <Toast
        id="1"
        message="Test"
        type="success"
        onClose={() => {}}
      />
    );

    const closeButton = screen.getByRole('button', { name: /close/i });
    fireEvent.click(closeButton);

    const toast = screen.getByText('Test').closest('.toast');
    expect(toast).toHaveClass('toast-exit');
  });

  it('has correct data attribute for ID', () => {
    render(
      <Toast
        id="test-123"
        message="Test"
        type="success"
        onClose={() => {}}
      />
    );

    const toast = screen.getByText('Test').closest('.toast');
    expect(toast).toHaveAttribute('data-toast-id', 'test-123');
  });
});
