import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Input from '@/components/ui/Input';

describe('Input Component', () => {
  it('renders with label', () => {
    render(<Input label="Email" />);
    expect(screen.getByLabelText('Email')).toBeTruthy();
  });

  it('shows required indicator when required prop is true', () => {
    render(<Input label="Email" required />);
    expect(screen.getByText('*')).toBeTruthy();
  });

  it('displays error message when error prop is provided', () => {
    render(<Input label="Email" error="This field is required" />);
    expect(screen.getByText('This field is required')).toBeTruthy();
  });

  it('error message has role alert', () => {
    render(<Input label="Email" error="This field is required" />);
    const errorMsg = screen.getByText('This field is required');
    expect(errorMsg).toHaveAttribute('role', 'alert');
  });

  it('displays helper text when no error', () => {
    render(<Input label="Email" helperText="Enter your email address" />);
    expect(screen.getByText('Enter your email address')).toBeTruthy();
  });

  it('does not display helper text when error is shown', () => {
    render(<Input label="Email" error="Invalid" helperText="Helper" />);
    expect(screen.queryByText('Helper')).toBeNull();
    expect(screen.getByText('Invalid')).toBeTruthy();
  });

  it('applies error styling when error prop is provided', () => {
    render(<Input label="Email" error="Invalid email" />);
    const input = screen.getByLabelText('Email');
    expect(input.className).toContain('input-error');
  });

  it('handles user input', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(<Input label="Email" onChange={handleChange} />);
    
    const input = screen.getByLabelText('Email');
    await user.type(input, 'test');
    
    expect(handleChange).toHaveBeenCalled();
  });

  it('can be disabled', () => {
    render(<Input label="Email" disabled />);
    const input = screen.getByLabelText('Email');
    expect(input.disabled).toBe(true);
  });

  it('supports different input types', () => {
    const { rerender } = render(<Input label="Email" type="email" />);
    expect(screen.getByLabelText('Email').type).toBe('email');

    rerender(<Input label="Password" type="password" />);
    expect(screen.getByLabelText('Password').type).toBe('password');

    rerender(<Input label="Phone" type="tel" />);
    expect(screen.getByLabelText('Phone').type).toBe('tel');
  });

  describe('Sizes', () => {
    it('applies small size class', () => {
      render(<Input label="Small" size="sm" />);
      const input = screen.getByLabelText('Small');
      expect(input.className).toContain('input-size-sm');
    });

    it('applies base size class', () => {
      render(<Input label="Base" size="base" />);
      const input = screen.getByLabelText('Base');
      expect(input.className).toContain('input-size-base');
    });

    it('applies large size class', () => {
      render(<Input label="Large" size="lg" />);
      const input = screen.getByLabelText('Large');
      expect(input.className).toContain('input-size-lg');
    });
  });

  describe('Icons', () => {
    const TestIcon = () => <svg data-testid="test-icon"><path /></svg>;

    it('renders left icon', () => {
      render(<Input label="Search" leftIcon={<TestIcon />} />);
      expect(screen.getByTestId('test-icon')).toBeTruthy();
    });

    it('renders right icon', () => {
      render(<Input label="Password" rightIcon={<TestIcon />} />);
      expect(screen.getByTestId('test-icon')).toBeTruthy();
    });

    it('renders both left and right icons', () => {
      const LeftIcon = () => <svg data-testid="left-icon"><path /></svg>;
      const RightIcon = () => <svg data-testid="right-icon"><path /></svg>;
      render(<Input label="Search" leftIcon={<LeftIcon />} rightIcon={<RightIcon />} />);
      expect(screen.getByTestId('left-icon')).toBeTruthy();
      expect(screen.getByTestId('right-icon')).toBeTruthy();
    });

    it('left icon click handler works', async () => {
      const user = userEvent.setup();
      const handleIconClick = vi.fn();
      const TestIcon = () => <svg data-testid="test-icon"><path /></svg>;
      render(<Input label="Search" leftIcon={<TestIcon />} onLeftIconClick={handleIconClick} />);
      
      await user.click(screen.getByLabelText('Left icon'));
      expect(handleIconClick).toHaveBeenCalledOnce();
    });

    it('right icon click handler works', async () => {
      const user = userEvent.setup();
      const handleIconClick = vi.fn();
      const TestIcon = () => <svg data-testid="test-icon"><path /></svg>;
      render(<Input label="Search" rightIcon={<TestIcon />} onRightIconClick={handleIconClick} />);
      
      await user.click(screen.getByLabelText('Right icon'));
      expect(handleIconClick).toHaveBeenCalledOnce();
    });

    it('applies padding when left icon is present', () => {
      const TestIcon = () => <svg data-testid="test-icon"><path /></svg>;
      render(<Input label="Search" leftIcon={<TestIcon />} />);
      const input = screen.getByLabelText('Search');
      expect(input.className).toContain('input-has-left-icon');
    });

    it('applies padding when right icon is present', () => {
      const TestIcon = () => <svg data-testid="test-icon"><path /></svg>;
      render(<Input label="Search" rightIcon={<TestIcon />} />);
      const input = screen.getByLabelText('Search');
      expect(input.className).toContain('input-has-right-icon');
    });
  });

  it('forwards ref correctly', () => {
    const ref = { current: null };
    render(<Input label="Email" ref={ref} />);
    expect(ref.current).toBeTruthy();
    expect(ref.current.tagName).toBe('INPUT');
  });

  it('applies fullWidth by default', () => {
    render(<Input label="Email" />);
    const wrapper = screen.getByLabelText('Email').closest('.input-wrapper');
    expect(wrapper.className).not.toContain('input-inline');
  });

  it('can be inline (not fullWidth)', () => {
    render(<Input label="Email" fullWidth={false} />);
    const wrapper = screen.getByLabelText('Email').closest('.input-wrapper');
    expect(wrapper.className).toContain('input-inline');
  });

  describe('Accessibility', () => {
    it('associates label with input via htmlFor', () => {
      render(<Input label="Email" id="email-input" />);
      const label = screen.getByText('Email');
      const input = screen.getByLabelText('Email');
      expect(label).toHaveAttribute('for', 'email-input');
      expect(input).toHaveAttribute('id', 'email-input');
    });

    it('generates ID from label if not provided', () => {
      render(<Input label="Email Address" />);
      const input = screen.getByLabelText('Email Address');
      expect(input).toHaveAttribute('id', 'input-email-address');
    });

    it('sets aria-invalid when error exists', () => {
      render(<Input label="Email" error="Invalid" />);
      const input = screen.getByLabelText('Email');
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    it('sets aria-describedby for error', () => {
      render(<Input label="Email" id="email" error="Invalid email" />);
      const input = screen.getByLabelText('Email');
      expect(input).toHaveAttribute('aria-describedby', 'email-error');
    });

    it('sets aria-describedby for helper text', () => {
      render(<Input label="Email" id="email" helperText="Enter your email" />);
      const input = screen.getByLabelText('Email');
      expect(input).toHaveAttribute('aria-describedby', 'email-helper');
    });

    it('sets aria-required when required', () => {
      render(<Input label="Email" required />);
      const input = screen.getByLabelText(/Email/);
      expect(input).toHaveAttribute('aria-required', 'true');
    });

    it('is keyboard accessible', async () => {
      const user = userEvent.setup();
      render(<Input label="Email" />);
      
      const input = screen.getByLabelText('Email');
      await user.tab();
      expect(document.activeElement).toBe(input);
    });
  });
});

