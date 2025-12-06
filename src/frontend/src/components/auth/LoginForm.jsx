import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useLogin from '../../hooks/useLogin';
import { validateEmail } from '../../services/authService';
import Input from '../ui/Input';
import Button from '../ui/Button';
import Card from '../ui/Card';
import Container from '../ui/Container';
import Alert from '../ui/Alert';
import './auth.css';

/**
 * Login Form Component
 * Handles user login with email/password and Google authentication
 * Fully responsive with mobile-first design
 */
const LoginForm = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: true // Default to remembering user
  });
  const [formErrors, setFormErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  const { login, loginWithGoogle, loading, error } = useLogin();
  const navigate = useNavigate();

  // Handle input changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const inputValue = type === 'checkbox' ? checked : value;
    setFormData(prev => ({ ...prev, [name]: inputValue }));
    
    // Clear error for this field when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Validate form before submission
  const validateForm = () => {
    const errors = {};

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

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const result = await login(formData.email, formData.password, formData.rememberMe);

    if (result.success) {
      // Redirect to dashboard/home
      navigate('/');
    }
  };

  // Handle Google login
  const handleGoogleLogin = async () => {
    const result = await loginWithGoogle(formData.rememberMe);

    if (result.success) {
      // Redirect to dashboard/home
      navigate('/');
    }
  };

  // Toggle password visibility
  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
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

  return (
    <div className="login-form-container">
      <Container size="sm" className="login-form-wrapper">
        <a href="/" className="auth-brand">
          <span className="brand-mark" aria-hidden="true">B</span>
          Daily Brief
        </a>
        <Card variant="elevated" padding="lg" className="login-form-card">
          <div className="login-form-header">
            <h1 className="login-form-title">Welcome Back</h1>
            <p className="login-form-subtitle">
              Sign in to access your personalized news feed
            </p>
          </div>

          <form onSubmit={handleSubmit} className="login-form" noValidate>
            {error && <Alert type="error" message={error} />}

            <Input
              label="Email Address"
              name="email"
              id="login-email"
              type="email"
              size="base"
              value={formData.email}
              onChange={handleChange}
              error={formErrors.email}
              placeholder="you@example.com"
              required
              disabled={loading}
              autoComplete="email"
            />

            <Input
              label="Password"
              name="password"
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              size="base"
              value={formData.password}
              onChange={handleChange}
              error={formErrors.password}
              placeholder="••••••••"
              required
              disabled={loading}
              autoComplete="current-password"
              rightIcon={<EyeIcon isOpen={showPassword} />}
              onRightIconClick={togglePasswordVisibility}
              rightIconLabel={showPassword ? 'Hide password' : 'Show password'}
            />

            <div className="login-form-options">
              <label className="login-remember">
                <input 
                  type="checkbox" 
                  name="rememberMe"
                  checked={formData.rememberMe}
                  onChange={handleChange}
                  disabled={loading}
                  className="login-checkbox"
                />
                <span>Remember me</span>
              </label>
              <a href="/forgot-password" className="login-forgot-link">
                Forgot password?
              </a>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              disabled={loading}
            >
              Sign In
            </Button>

            <div className="login-divider">
              <span className="login-divider-line"></span>
              <span className="login-divider-text">OR</span>
              <span className="login-divider-line"></span>
            </div>

            <Button
              type="button"
              variant="outline"
              size="lg"
              fullWidth
              onClick={handleGoogleLogin}
              disabled={loading}
              icon={
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              }
              iconPosition="left"
            >
              Continue with Google
            </Button>
          </form>

          <div className="login-form-footer">
            <p className="login-form-footer-text">
              Don't have an account?{' '}
              <a href="/register" className="login-form-link">
                Sign up
              </a>
            </p>
          </div>
        </Card>
      </Container>
    </div>
  );
};

export default LoginForm;

