import './Alert.css';

/**
 * Alert component for displaying success, error, warning, or info messages
 */
const Alert = ({ 
  type = 'info', 
  message, 
  onClose,
  className = '' 
}) => {
  if (!message) return null;

  const icons = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ⓘ'
  };

  return (
    <div 
      className={`alert alert-${type} ${className}`}
      role="alert"
      aria-live="polite"
    >
      <span className="alert-icon" aria-hidden="true">
        {icons[type]}
      </span>
      <span className="alert-message">{message}</span>
      {onClose && (
        <button
          className="alert-close"
          onClick={onClose}
          aria-label="Close alert"
          type="button"
        >
          ×
        </button>
      )}
    </div>
  );
};

export default Alert;
