import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import './Unsubscribe.css';

const Unsubscribe = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading');
  const [email, setEmail] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    // Get status and email from URL params
    const urlStatus = searchParams.get('status');
    const urlEmail = searchParams.get('email');
    const urlMessage = searchParams.get('message');

    if (urlStatus === 'success') {
      setStatus('success');
      setEmail(decodeURIComponent(urlEmail || ''));
    } else if (urlStatus === 'error') {
      setStatus('error');
      setErrorMessage(decodeURIComponent(urlMessage || 'Failed to unsubscribe'));
    } else {
      setStatus('invalid');
    }
  }, [searchParams]);

  const handleGoToPreferences = () => {
    navigate('/preferences');
  };

  const handleGoHome = () => {
    navigate('/');
  };

  if (status === 'loading') {
    return (
      <div className="unsubscribe-container">
        <div className="unsubscribe-card">
          <div className="loading-spinner"></div>
          <p>Processing your request...</p>
        </div>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="unsubscribe-container">
        <div className="unsubscribe-card success">
          <div className="unsubscribe-icon success-icon">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>

          <h1>You've Been Unsubscribed</h1>
          
          <p className="unsubscribe-message">
            We're sorry to see you go. You have been successfully unsubscribed from News Emailer,
            and you won't receive any more news digests from us.
          </p>

          {email && (
            <div className="email-info">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
              </svg>
              <span>{email}</span>
            </div>
          )}

          <div className="unsubscribe-info">
            <h3>What happens next?</h3>
            <ul>
              <li>You'll receive a confirmation email shortly</li>
              <li>No more news digests will be sent to your inbox</li>
              <li>It may take up to 24 hours to process your request</li>
            </ul>
          </div>

          <div className="feedback-section">
            <p className="feedback-text">
              We'd love to know why you're leaving. Your feedback helps us improve!
            </p>
          </div>

          <div className="resubscribe-section">
            <p className="resubscribe-text">
              Changed your mind? You can resubscribe anytime from your preferences.
            </p>
            <div className="button-group">
              <Button
                variant="primary"
                onClick={handleGoToPreferences}
                fullWidth
              >
                Go to Preferences
              </Button>
              <Button
                variant="secondary"
                onClick={handleGoHome}
                fullWidth
              >
                Return Home
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="unsubscribe-container">
        <div className="unsubscribe-card error">
          <div className="unsubscribe-icon error-icon">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>

          <h1>Unsubscribe Failed</h1>
          
          <p className="unsubscribe-message error-message">
            {errorMessage || 'We encountered an issue while processing your unsubscribe request.'}
          </p>

          <div className="error-help">
            <h3>What you can do:</h3>
            <ul>
              <li>Try using the unsubscribe link from the email again</li>
              <li>Update your preferences manually from your account settings</li>
              <li>Contact our support team if the problem persists</li>
            </ul>
          </div>

          <div className="button-group">
            <Button
              variant="primary"
              onClick={handleGoToPreferences}
              fullWidth
            >
              Go to Preferences
            </Button>
            <Button
              variant="secondary"
              onClick={handleGoHome}
              fullWidth
            >
              Return Home
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Invalid link
  return (
    <div className="unsubscribe-container">
      <div className="unsubscribe-card invalid">
        <div className="unsubscribe-icon warning-icon">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>

        <h1>Invalid Unsubscribe Link</h1>
        
        <p className="unsubscribe-message">
          This unsubscribe link appears to be invalid or has expired.
        </p>

        <div className="button-group">
          <Button
            variant="primary"
            onClick={handleGoToPreferences}
            fullWidth
          >
            Manage Preferences
          </Button>
          <Button
            variant="secondary"
            onClick={handleGoHome}
            fullWidth
          >
            Return Home
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Unsubscribe;
