import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { resetPassword, validateEmail } from '../../services/authService';
import Input from '../ui/Input';
import Button from '../ui/Button';
import Card from '../ui/Card';
import Container from '../ui/Container';
import Alert from '../ui/Alert';
import './auth.css';

/**
 * Forgot Password Form Component
 * Handles password reset requests with email validation
 * Fully responsive with mobile-first design
 */
const ForgotPasswordForm = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [emailError, setEmailError] = useState('');

  const validateForm = () => {
    let isValid = true;

    // Validate email
    if (!email.trim()) {
      setEmailError('Email is required');
      isValid = false;
    } else if (!validateEmail(email)) {
      setEmailError('Please enter a valid email address');
      isValid = false;
    } else {
      setEmailError('');
    }

    return isValid;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      await resetPassword(email);
      setSuccess(true);
      setEmail(''); // Clear form
      
      // Redirect to login after 5 seconds
      setTimeout(() => {
        navigate('/login');
      }, 5000);
    } catch (err) {
      console.error('Password reset error:', err);
      
      // Handle specific Firebase errors
      if (err.code === 'auth/user-not-found') {
        setError('No account found with this email address');
      } else if (err.code === 'auth/invalid-email') {
        setError('Invalid email address');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Too many requests. Please try again later');
      } else {
        setError('Failed to send password reset email. Please try again');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    navigate('/login');
  };

  // Email icon for input field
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
    <div className="forgot-password-container">
      <Container size="sm" className="forgot-password-wrapper">
        <a href="/" className="auth-brand">
          <span className="brand-mark" aria-hidden="true">B</span>
          Daily Brief
        </a>
        <Card variant="elevated" padding="lg" className="forgot-password-card">
          <div className="forgot-password-header">
            <h1 className="forgot-password-title">Reset Password</h1>
            <p className="forgot-password-description">
              Enter your email address and we'll send you a link to reset your password.
            </p>
          </div>

          {success && (
            <Alert
              type="success"
              message="Password reset email sent! Check your inbox for instructions. Redirecting to login..."
            />
          )}

          {error && (
            <Alert
              type="error"
              message={error}
              onClose={() => setError('')}
            />
          )}

          {!success && (
            <form onSubmit={handleSubmit} className="forgot-password-form" noValidate>
              <Input
                label="Email Address"
                name="email"
                id="forgot-password-email"
                type="email"
                size="base"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                error={emailError}
                required
                disabled={loading}
                autoComplete="email"
                leftIcon={<EmailIcon />}
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={loading}
                disabled={loading}
                fullWidth
              >
                Send Reset Link
              </Button>

              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handleBackToLogin}
                disabled={loading}
                fullWidth
              >
                Back to Login
              </Button>
            </form>
          )}

          {success && (
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={handleBackToLogin}
              fullWidth
            >
              Back to Login
            </Button>
          )}
        </Card>
      </Container>
    </div>
  );
};

export default ForgotPasswordForm;
