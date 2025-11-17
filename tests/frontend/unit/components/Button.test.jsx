import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Button from '@/components/ui/Button';

describe('Button Component', () => {
  it('renders children correctly', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeTruthy();
  });

  it('handles click events', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click me</Button>);
    
    await user.click(screen.getByText('Click me'));
    expect(handleClick).toHaveBeenCalledOnce();
  });

  it('prevents click when disabled', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(<Button onClick={handleClick} disabled>Click me</Button>);
    
    await user.click(screen.getByRole('button'));
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('prevents click when loading', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(<Button onClick={handleClick} loading>Click me</Button>);
    
    await user.click(screen.getByRole('button'));
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('shows loading spinner when loading prop is true', () => {
    render(<Button loading>Submit</Button>);
    expect(document.querySelector('.btn-spinner')).toBeTruthy();
  });

  it('has aria-busy when loading', () => {
    render(<Button loading>Submit</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
  });

  it('is disabled when loading', () => {
    render(<Button loading>Submit</Button>);
    expect(screen.getByRole('button').disabled).toBe(true);
  });

  it('is disabled when disabled prop is true', () => {
    render(<Button disabled>Submit</Button>);
    expect(screen.getByRole('button').disabled).toBe(true);
  });

  it('has aria-disabled when disabled', () => {
    render(<Button disabled>Submit</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('aria-disabled', 'true');
  });

  describe('Variants', () => {
    it('applies primary variant class', () => {
      render(<Button variant="primary">Primary</Button>);
      expect(screen.getByRole('button').className).toContain('btn-primary');
    });

    it('applies secondary variant class', () => {
      render(<Button variant="secondary">Secondary</Button>);
      expect(screen.getByRole('button').className).toContain('btn-secondary');
    });

    it('applies outline variant class', () => {
      render(<Button variant="outline">Outline</Button>);
      expect(screen.getByRole('button').className).toContain('btn-outline');
    });

    it('applies ghost variant class', () => {
      render(<Button variant="ghost">Ghost</Button>);
      expect(screen.getByRole('button').className).toContain('btn-ghost');
    });

    it('applies danger variant class', () => {
      render(<Button variant="danger">Danger</Button>);
      expect(screen.getByRole('button').className).toContain('btn-danger');
    });
  });

  describe('Sizes', () => {
    it('applies small size class', () => {
      render(<Button size="sm">Small</Button>);
      expect(screen.getByRole('button').className).toContain('btn-sm');
    });

    it('applies base size class', () => {
      render(<Button size="base">Base</Button>);
      expect(screen.getByRole('button').className).toContain('btn-base');
    });

    it('applies large size class', () => {
      render(<Button size="lg">Large</Button>);
      expect(screen.getByRole('button').className).toContain('btn-lg');
    });
  });

  describe('Icons', () => {
    const TestIcon = () => <svg data-testid="test-icon"><path /></svg>;

    it('renders left icon', () => {
      render(<Button icon={<TestIcon />} iconPosition="left">With Icon</Button>);
      expect(screen.getByTestId('test-icon')).toBeTruthy();
    });

    it('renders right icon', () => {
      render(<Button icon={<TestIcon />} iconPosition="right">With Icon</Button>);
      expect(screen.getByTestId('test-icon')).toBeTruthy();
    });

    it('icon has aria-hidden attribute', () => {
      render(<Button icon={<TestIcon />}>With Icon</Button>);
      const iconWrapper = screen.getByTestId('test-icon').parentElement;
      expect(iconWrapper).toHaveAttribute('aria-hidden', 'true');
    });

    it('renders with left icon position', () => {
      render(<Button icon={<TestIcon />} iconPosition="left">With Icon</Button>);
      const button = screen.getByRole('button');
      const icon = screen.getByTestId('test-icon');
      expect(button).toContainElement(icon);
    });

    it('renders with right icon position', () => {
      render(<Button icon={<TestIcon />} iconPosition="right">With Icon</Button>);
      const button = screen.getByRole('button');
      const icon = screen.getByTestId('test-icon');
      expect(button).toContainElement(icon);
    });
  });

  it('applies full width class when fullWidth prop is true', () => {
    render(<Button fullWidth>Full Width</Button>);
    expect(screen.getByRole('button').className).toContain('btn-full-width');
  });

  it('applies custom className', () => {
    render(<Button className="custom-class">Custom</Button>);
    expect(screen.getByRole('button').className).toContain('custom-class');
  });

  it('forwards ref correctly', () => {
    const ref = { current: null };
    render(<Button ref={ref}>Button</Button>);
    expect(ref.current).toBeTruthy();
    expect(ref.current.tagName).toBe('BUTTON');
  });

  it('sets correct button type', () => {
    const { rerender } = render(<Button type="submit">Submit</Button>);
    expect(screen.getByRole('button').type).toBe('submit');

    rerender(<Button type="button">Button</Button>);
    expect(screen.getByRole('button').type).toBe('button');
  });

  describe('Accessibility', () => {
    it('has button role', () => {
      render(<Button>Accessible</Button>);
      expect(screen.getByRole('button')).toBeTruthy();
    });

    it('is keyboard accessible', async () => {
      const user = userEvent.setup();
      const handleClick = vi.fn();
      render(<Button onClick={handleClick}>Keyboard</Button>);
      
      const button = screen.getByRole('button');
      button.focus();
      expect(document.activeElement).toBe(button);
      
      await user.keyboard('{Enter}');
      expect(handleClick).toHaveBeenCalled();
    });

    it('loading spinner has aria-label', () => {
      render(<Button loading>Loading</Button>);
      const spinner = document.querySelector('.btn-spinner');
      expect(spinner).toHaveAttribute('aria-label', 'Loading');
    });

    it('loading spinner has role status', () => {
      render(<Button loading>Loading</Button>);
      const spinner = document.querySelector('.btn-spinner');
      expect(spinner).toHaveAttribute('role', 'status');
    });
  });
});

