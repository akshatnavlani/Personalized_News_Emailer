import { useMemo } from 'react';
import { validatePasswordComplexity } from '../../services/authService';
import './PasswordStrengthIndicator.css';

/**
 * Password Strength Indicator Component
 * Shows real-time feedback on password complexity
 */
const PasswordStrengthIndicator = ({ password }) => {
  const strength = useMemo(() => {
    if (!password) return { level: 0, text: '', color: '' };

    const validation = validatePasswordComplexity(password);
    const passedChecks = 5 - validation.errors.length;

    if (passedChecks === 0) {
      return { level: 0, text: 'Very Weak', color: 'very-weak' };
    } else if (passedChecks === 1 || passedChecks === 2) {
      return { level: 1, text: 'Weak', color: 'weak' };
    } else if (passedChecks === 3) {
      return { level: 2, text: 'Fair', color: 'fair' };
    } else if (passedChecks === 4) {
      return { level: 3, text: 'Good', color: 'good' };
    } else {
      return { level: 4, text: 'Strong', color: 'strong' };
    }
  }, [password]);

  const requirements = useMemo(() => {
    if (!password) return [];
    
    return [
      { text: 'At least 8 characters', met: password.length >= 8 },
      { text: 'One uppercase letter', met: /[A-Z]/.test(password) },
      { text: 'One lowercase letter', met: /[a-z]/.test(password) },
      { text: 'One number', met: /\d/.test(password) },
      { text: 'One special character', met: /[!@#$%^&*(),.?":{}|<>]/.test(password) }
    ];
  }, [password]);

  if (!password) return null;

  return (
    <div className="password-strength" role="status" aria-live="polite">
      <div className="password-strength-header">
        <span className="password-strength-label">Password Strength:</span>
        <span className={`password-strength-text password-strength-${strength.color}`}>
          {strength.text}
        </span>
      </div>
      
      <div className="password-strength-bars">
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            className={`password-strength-bar ${
              index < strength.level ? `password-strength-bar-${strength.color}` : ''
            }`}
          />
        ))}
      </div>

      <div className="password-requirements">
        <p className="password-requirements-title">Password must contain:</p>
        <ul className="password-requirements-list">
          {requirements.map((req, index) => (
            <li
              key={index}
              className={`password-requirement ${req.met ? 'password-requirement-met' : ''}`}
            >
              <span className="password-requirement-icon" aria-hidden="true">
                {req.met ? '✓' : '○'}
              </span>
              <span>{req.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default PasswordStrengthIndicator;
