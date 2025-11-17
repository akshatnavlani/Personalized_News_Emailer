import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import './VerificationSuccess.css';

const VerificationSuccess = () => {
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    // Countdown timer
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          navigate('/login');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [navigate]);

  const handleGoToLogin = () => {
    navigate('/login');
  };

  return (
    <div className="verification-success-container">
      <div className="verification-success-card">
        <div className="success-icon">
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

        <h1>Email Verified Successfully!</h1>
        
        <p className="success-message">
          Your email address has been verified. You can now access all features of your account.
        </p>

        <div className="redirect-info">
          <p>Redirecting to login in {countdown} seconds...</p>
        </div>

        <Button
          variant="primary"
          onClick={handleGoToLogin}
          fullWidth
        >
          Go to Login Now
        </Button>
      </div>
    </div>
  );
};

export default VerificationSuccess;
