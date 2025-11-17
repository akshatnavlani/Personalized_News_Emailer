import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Alert from '@/components/ui/Alert';

describe('Alert Component', () => {
  it('renders with message', () => {
    render(<Alert type="info" message="This is an info message" />);
    expect(screen.getByText('This is an info message')).toBeTruthy();
  });

  it('does not render when message is null or undefined', () => {
    const { container } = render(<Alert type="info" message={null} />);
    expect(container.firstChild).toBeNull();
  });

  it('applies correct type classes', () => {
    const { rerender, container } = render(<Alert type="success" message="Success" />);
    expect(container.querySelector('.alert-success')).toBeTruthy();

    rerender(<Alert type="error" message="Error" />);
    expect(container.querySelector('.alert-error')).toBeTruthy();

    rerender(<Alert type="warning" message="Warning" />);
    expect(container.querySelector('.alert-warning')).toBeTruthy();

    rerender(<Alert type="info" message="Info" />);
    expect(container.querySelector('.alert-info')).toBeTruthy();
  });

  it('shows correct icon for each type', () => {
    const { rerender } = render(<Alert type="success" message="Success" />);
    expect(screen.getByText('✓')).toBeTruthy();

    rerender(<Alert type="error" message="Error" />);
    expect(screen.getByText('✕')).toBeTruthy();

    rerender(<Alert type="warning" message="Warning" />);
    expect(screen.getByText('⚠')).toBeTruthy();

    rerender(<Alert type="info" message="Info" />);
    expect(screen.getByText('ⓘ')).toBeTruthy();
  });

  it('shows close button when onClose is provided', () => {
    const handleClose = vi.fn();
    render(<Alert type="info" message="Message" onClose={handleClose} />);
    expect(screen.getByLabelText('Close alert')).toBeTruthy();
  });

  it('calls onClose when close button is clicked', async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();
    render(<Alert type="info" message="Message" onClose={handleClose} />);
    
    await user.click(screen.getByLabelText('Close alert'));
    expect(handleClose).toHaveBeenCalledOnce();
  });

  it('does not show close button when onClose is not provided', () => {
    render(<Alert type="info" message="Message" />);
    expect(screen.queryByLabelText('Close alert')).toBeNull();
  });

  it('has correct ARIA attributes', () => {
    render(<Alert type="info" message="Message" />);
    const alert = screen.getByRole('alert');
    expect(alert.getAttribute('aria-live')).toBe('polite');
  });
});
