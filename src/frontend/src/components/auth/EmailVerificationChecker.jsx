import { useState } from 'react';
import { resendVerificationEmail } from '../../services/authService';
import Button from '../ui/Button';
import Alert from '../ui/Alert';
import Icon from '../ui/Icon';
import './EmailVerificationChecker.css';

const EmailVerificationChecker = ({ user, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleResendVerification = async () => {
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      await resendVerificationEmail();
      setSuccess(true);
      
      // Auto-close success message after 5 seconds
      setTimeout(() => {
        setSuccess(false);
      }, 5000);
    } catch (err) {
      console.error('Resend verification error:', err);
      
      if (err.code === 'auth/too-many-requests') {
        setError('Too many requests. Please try again later');
      } else {
        setError('Failed to send verification email. Please try again');
      }
    } finally {
      setLoading(false);
    }
  };

  // Don't render if email is already verified
  if (user?.emailVerified) {
    return null;
  }

  return (
    <div className="email-verification-banner">
      <div className="verification-content">
        <div className="verification-icon" aria-hidden="true"><Icon name="mail" size={20} /></div>
        <div className="verification-message">
          <h4>Email Verification Required</h4>
          <p>
            Please verify your email address ({user?.email}) to access all features.
            Check your inbox for the verification link.
          </p>
          
          {success && (
            <Alert
              type="success"
              message="Verification email sent! Please check your inbox."
            />
          )}
          
          {error && (
            <Alert
              type="error"
              message={error}
              onClose={() => setError('')}
            />
          )}
        </div>
        <div className="verification-actions">
          <Button
            variant="primary"
            onClick={handleResendVerification}
            loading={loading}
            disabled={loading || success}
          >
            {loading ? 'Sending...' : success ? 'Sent!' : 'Resend Email'}
          </Button>
          {onClose && (
            <Button
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Dismiss
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmailVerificationChecker;
