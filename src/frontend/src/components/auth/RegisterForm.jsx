import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useRegister from '../../hooks/useRegister';
import { validateEmail } from '../../services/authService';
import Input from '../ui/Input';
import Button from '../ui/Button';
import Card from '../ui/Card';
import Container from '../ui/Container';
import Alert from '../ui/Alert';
import PasswordStrengthIndicator from './PasswordStrengthIndicator';
import './auth.css';

/**
 * Registration Form Component
 * Handles user registration with email validation and password complexity
 * Fully responsive with mobile-first design
 */
const RegisterForm = () => {
  const [formData, setFormData] = useState({
    displayName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [formErrors, setFormErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const { register, loading, error, success } = useRegister();
  const navigate = useNavigate();

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error for this field when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Validate form before submission
  const validateForm = () => {
    const errors = {};

    // Display name validation
    if (!formData.displayName.trim()) {
      errors.displayName = 'Display name is required';
    } else if (formData.displayName.trim().length < 2) {
      errors.displayName = 'Display name must be at least 2 characters';
    }

    // Email validation
    if (!formData.email) {
      errors.email = 'Email is required';
    } else if (!validateEmail(formData.email)) {
      errors.email = 'Please enter a valid email address';
    }

    // Password validation
    if (!formData.password) {
      errors.password = 'Password is required';
    }

    // Confirm password validation
    if (!formData.confirmPassword) {
      errors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const result = await register(
      formData.email,
      formData.password,
      formData.displayName.trim()
    );

    if (result.success) {
      // Redirect to login after 2 seconds
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    }
  };

  // Eye icon for password toggle
  const EyeIcon = ({ isOpen }) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
      width="20"
      height="20"
      aria-hidden="true"
    >
      {isOpen ? (
        <path d="M10 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z" />
      ) : (
        <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" />
      )}
      <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
    </svg>
  );

  // User icon for display name
  const UserIcon = () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
      width="20"
      height="20"
      aria-hidden="true"
    >
      <path d="M10 8a3 3 0 100-6 3 3 0 000 6zM3.465 14.493a1.23 1.23 0 00.41 1.412A9.957 9.957 0 0010 18c2.31 0 4.438-.784 6.131-2.1.43-.333.604-.903.408-1.41a7.002 7.002 0 00-13.074.003z" />
    </svg>
  );

  // Email icon
  const EmailIcon = () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
      width="20"
      height="20"
      aria-hidden="true"
    >
      <path d="M3 4a2 2 0 00-2 2v1.161l8.441 4.221a1.25 1.25 0 001.118 0L19 7.162V6a2 2 0 00-2-2H3z" />
      <path d="M19 8.839l-7.77 3.885a2.75 2.75 0 01-2.46 0L1 8.839V14a2 2 0 002 2h14a2 2 0 002-2V8.839z" />
    </svg>
  );

  return (
    <div className="register-form-container">
      <Container size="sm" className="register-form-wrapper">
        <a href="/" className="auth-brand">
          <span className="brand-mark" aria-hidden="true">B</span>
          Daily Brief
        </a>
        <Card variant="elevated" padding="lg" className="register-form-card">
          <div className="register-form-header">
            <h1 className="register-form-title">Create Account</h1>
            <p className="register-form-subtitle">
              Join us to get personalized news delivered to your inbox
            </p>
          </div>

          <form onSubmit={handleSubmit} className="register-form" noValidate>
            {error && <Alert type="error" message={error} />}
            {success && (
              <Alert
                type="success"
                message="Registration successful! Please check your email to verify your account. Redirecting to login..."
              />
            )}

            <Input
              label="Display Name"
              name="displayName"
              id="register-displayName"
              type="text"
              size="base"
              value={formData.displayName}
              onChange={handleChange}
              error={formErrors.displayName}
              placeholder="John Doe"
              required
              disabled={loading}
              autoComplete="name"
              leftIcon={<UserIcon />}
            />

            <Input
              label="Email Address"
              name="email"
              id="register-email"
              type="email"
              size="base"
              value={formData.email}
              onChange={handleChange}
              error={formErrors.email}
              placeholder="you@example.com"
              required
              disabled={loading}
              autoComplete="email"
              leftIcon={<EmailIcon />}
            />

            <Input
              label="Password"
              name="password"
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              size="base"
              value={formData.password}
              onChange={handleChange}
              error={formErrors.password}
              placeholder="••••••••"
              required
              disabled={loading}
              autoComplete="new-password"
              rightIcon={<EyeIcon isOpen={showPassword} />}
              onRightIconClick={() => setShowPassword(!showPassword)}
              rightIconLabel={showPassword ? 'Hide password' : 'Show password'}
            />

            {formData.password && (
              <PasswordStrengthIndicator password={formData.password} />
            )}

            <Input
              label="Confirm Password"
              name="confirmPassword"
              id="register-confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              size="base"
              value={formData.confirmPassword}
              onChange={handleChange}
              error={formErrors.confirmPassword}
              placeholder="••••••••"
              required
              disabled={loading}
              autoComplete="new-password"
              rightIcon={<EyeIcon isOpen={showConfirmPassword} />}
              onRightIconClick={() => setShowConfirmPassword(!showConfirmPassword)}
              rightIconLabel={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              disabled={loading || success}
            >
              Create Account
            </Button>
          </form>

          <div className="register-form-footer">
            <p className="register-form-footer-text">
              Already have an account?{' '}
              <a href="/login" className="register-form-link">
                Sign in
              </a>
            </p>
          </div>
        </Card>
      </Container>
    </div>
  );
};

export default RegisterForm;
