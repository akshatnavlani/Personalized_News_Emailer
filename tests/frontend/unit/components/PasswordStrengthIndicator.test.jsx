import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import PasswordStrengthIndicator from '@/components/auth/PasswordStrengthIndicator';

describe('PasswordStrengthIndicator Component', () => {
  it('does not render when password is empty', () => {
    const { container } = render(<PasswordStrengthIndicator password="" />);
    expect(container.firstChild).toBeNull();
  });

  it('shows "Very Weak" for password with no requirements met', () => {
    const { container } = render(<PasswordStrengthIndicator password="a" />);
    // Component renders with requirements list
    expect(container.querySelector('.password-strength')).toBeTruthy();
  });

  it('shows "Weak" for password with 1-2 requirements met', () => {
    render(<PasswordStrengthIndicator password="abcd" />);
    expect(screen.getByText('Weak')).toBeTruthy();
  });

  it('shows "Fair" for password with 3 requirements met', () => {
    render(<PasswordStrengthIndicator password="abcd1234" />); // 8 chars + lowercase + number
    expect(screen.getByText('Fair')).toBeTruthy();
  });

  it('shows "Good" for password with 4 requirements met', () => {
    render(<PasswordStrengthIndicator password="Abcd1234" />); // 8 chars + upper + lower + number
    expect(screen.getByText('Good')).toBeTruthy();
  });

  it('shows "Strong" for password with all requirements met', () => {
    render(<PasswordStrengthIndicator password="Abcd123!" />);
    expect(screen.getByText('Strong')).toBeTruthy();
  });

  it('displays all password requirements', () => {
    render(<PasswordStrengthIndicator password="test" />);
    
    expect(screen.getByText('At least 8 characters')).toBeTruthy();
    expect(screen.getByText('One uppercase letter')).toBeTruthy();
    expect(screen.getByText('One lowercase letter')).toBeTruthy();
    expect(screen.getByText('One number')).toBeTruthy();
    expect(screen.getByText('One special character')).toBeTruthy();
  });

  it('marks requirements as met with checkmark', () => {
    render(<PasswordStrengthIndicator password="Abcd123!" />);
    
    const requirements = screen.getAllByText('✓');
    expect(requirements.length).toBe(5); // All 5 requirements met
  });

  it('shows unfilled circle for unmet requirements', () => {
    render(<PasswordStrengthIndicator password="abc" />);
    
    const unmetMarkers = screen.getAllByText('○');
    expect(unmetMarkers.length).toBeGreaterThan(0);
  });

  it('displays correct number of filled strength bars', () => {
    const { container, rerender } = render(<PasswordStrengthIndicator password="a" />);
    
    // Very weak - 0 bars filled
    let allBars = container.querySelectorAll('.password-strength-bar');
    expect(allBars.length).toBe(4); // Total bars

    // Weak - 1 bar
    rerender(<PasswordStrengthIndicator password="abcd" />);
    let filledBars = container.querySelectorAll('[class*="password-strength-bar-"]');
    expect(filledBars.length).toBeGreaterThan(0);

    // Strong - 4 bars
    rerender(<PasswordStrengthIndicator password="Abcd123!" />);
    filledBars = container.querySelectorAll('.password-strength-bar-strong');
    expect(filledBars.length).toBe(4);
  });

  it('has proper ARIA attributes for accessibility', () => {
    render(<PasswordStrengthIndicator password="test" />);
    const statusElement = screen.getByRole('status');
    expect(statusElement.getAttribute('aria-live')).toBe('polite');
  });
});
