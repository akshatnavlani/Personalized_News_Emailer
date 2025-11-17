import PropTypes from 'prop-types';
import Container from '../ui/Container';
import Card from '../ui/Card';
import './AuthLayout.css';

/**
 * AuthLayout Component
 * Reusable layout wrapper for all authentication pages
 * Provides consistent gradient background, container, and card styling
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Content to render inside the card
 * @param {string} props.title - Page title (e.g., "Sign In", "Create Account")
 * @param {string} props.subtitle - Optional subtitle/description text
 * @param {string} props.className - Optional additional CSS class for the card
 * @param {boolean} props.showFooter - Whether to show the footer divider
 * @param {React.ReactNode} props.footer - Optional footer content (e.g., "Already have an account?")
 */
const AuthLayout = ({
  children,
  title,
  subtitle,
  className = '',
  showFooter = false,
  footer = null
}) => {
  return (
    <div className="auth-layout">
      <Container size="sm" className="auth-layout-wrapper">
        <Card 
          variant="elevated" 
          padding="lg" 
          className={`auth-layout-card ${className}`}
        >
          {/* Header Section */}
          {(title || subtitle) && (
            <div className="auth-layout-header">
              {title && <h1 className="auth-layout-title">{title}</h1>}
              {subtitle && <p className="auth-layout-subtitle">{subtitle}</p>}
            </div>
          )}

          {/* Main Content */}
          <div className="auth-layout-content">
            {children}
          </div>

          {/* Footer Section */}
          {showFooter && footer && (
            <div className="auth-layout-footer">
              {footer}
            </div>
          )}
        </Card>
      </Container>
    </div>
  );
};

AuthLayout.propTypes = {
  children: PropTypes.node.isRequired,
  title: PropTypes.string,
  subtitle: PropTypes.string,
  className: PropTypes.string,
  showFooter: PropTypes.bool,
  footer: PropTypes.node
};

export default AuthLayout;
