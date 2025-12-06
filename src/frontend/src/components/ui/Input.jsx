import { forwardRef, useMemo, memo } from 'react';
import PropTypes from 'prop-types';
import './Input.css';

/**
 * Reusable Input component with validation states
 * Supports text, email, password, number, tel, url, search types
 * Features: sizes, icons, validation states, accessibility
 * SM-20 Checkpoint 3: Optimized with React.memo and useMemo
 */
const Input = memo(forwardRef(({ 
  label, 
  error, 
  helperText,
  type = 'text',
  size = 'base',
  id,
  className = '',
  leftIconLabel,
  rightIconLabel,
  required = false,
  disabled = false,
  leftIcon,
  rightIcon,
  onLeftIconClick,
  onRightIconClick,
  fullWidth = true,
  ...props 
}, ref) => {
  const inputId = useMemo(() => 
    id || `input-${label?.toLowerCase().replace(/\s+/g, '-')}`, 
    [id, label]
  );
  
  const hasError = !!error;
  const hasLeftIcon = !!leftIcon;
  const hasRightIcon = !!rightIcon;

  const inputClasses = useMemo(() => [
    'input-field',
    `input-size-${size}`,
    hasError && 'input-error',
    hasLeftIcon && 'input-has-left-icon',
    hasRightIcon && 'input-has-right-icon',
    disabled && 'input-disabled'
  ].filter(Boolean).join(' '), [size, hasError, hasLeftIcon, hasRightIcon, disabled]);

  const wrapperClasses = useMemo(() => [
    'input-wrapper',
    !fullWidth && 'input-inline',
    className
  ].filter(Boolean).join(' '), [fullWidth, className]);

  return (
    <div className={wrapperClasses}>
      {label && (
        <label htmlFor={inputId} className="input-label">
          {label}
          {required && <span className="input-required" aria-label="required">*</span>}
        </label>
      )}
      <div className="input-container">
        {leftIcon && (onLeftIconClick ? (
          <button
            type="button"
            className="input-icon input-icon-left"
            onClick={onLeftIconClick}
            disabled={disabled}
            aria-label={leftIconLabel || 'Left icon'}
          >
            {leftIcon}
          </button>
        ) : (
          <span className="input-icon input-icon-left" aria-hidden="true">
            {leftIcon}
          </span>
        ))}
        <input
          ref={ref}
          id={inputId}
          type={type}
          className={inputClasses}
          disabled={disabled}
          aria-invalid={hasError}
          aria-describedby={hasError ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
          aria-required={required}
          {...props}
        />
        {rightIcon && (onRightIconClick ? (
          <button
            type="button"
            className="input-icon input-icon-right"
            onClick={onRightIconClick}
            disabled={disabled}
            aria-label={rightIconLabel || 'Right icon'}
          >
            {rightIcon}
          </button>
        ) : (
          <span className="input-icon input-icon-right" aria-hidden="true">
            {rightIcon}
          </span>
        ))}
      </div>
      {hasError && error && (
        <p id={`${inputId}-error`} className="input-error-text" role="alert">
          <svg 
            className="input-error-icon" 
            xmlns="http://www.w3.org/2000/svg" 
            viewBox="0 0 20 20" 
            fill="currentColor"
            aria-hidden="true"
          >
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" />
          </svg>
          {error}
        </p>
      )}
      {!hasError && helperText && (
        <p id={`${inputId}-helper`} className="input-helper-text">
          {helperText}
        </p>
      )}
    </div>
  );
}));

Input.displayName = 'Input';

Input.propTypes = {
  label: PropTypes.string,
  error: PropTypes.string,
  helperText: PropTypes.string,
  type: PropTypes.oneOf(['text', 'email', 'password', 'number', 'tel', 'url', 'search']),
  size: PropTypes.oneOf(['sm', 'base', 'lg']),
  id: PropTypes.string,
  className: PropTypes.string,
  leftIconLabel: PropTypes.string,
  rightIconLabel: PropTypes.string,
  required: PropTypes.bool,
  disabled: PropTypes.bool,
  leftIcon: PropTypes.node,
  rightIcon: PropTypes.node,
  onLeftIconClick: PropTypes.func,
  onRightIconClick: PropTypes.func,
  fullWidth: PropTypes.bool
};

export default Input;
