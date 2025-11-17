import PropTypes from 'prop-types';
import './Card.css';

/**
 * Card component for content sections
 * Features: variants, padding options, header/footer, hover states
 * Fully responsive and accessible
 */
const Card = ({ 
  variant = 'default',
  padding = 'base',
  hoverable = false,
  clickable = false,
  header,
  footer,
  children,
  className = '',
  onClick,
  ...props 
}) => {
  const cardClasses = [
    'card',
    `card-variant-${variant}`,
    `card-padding-${padding}`,
    hoverable && 'card-hoverable',
    clickable && 'card-clickable',
    className
  ].filter(Boolean).join(' ');

  const CardWrapper = clickable ? 'button' : 'div';

  return (
    <CardWrapper 
      className={cardClasses} 
      onClick={onClick}
      type={clickable ? 'button' : undefined}
      role={clickable && !onClick ? 'button' : undefined}
      tabIndex={clickable && !onClick ? 0 : undefined}
      {...props}
    >
      {header && (
        <div className="card-header">
          {header}
        </div>
      )}
      <div className="card-body">
        {children}
      </div>
      {footer && (
        <div className="card-footer">
          {footer}
        </div>
      )}
    </CardWrapper>
  );
};

Card.propTypes = {
  variant: PropTypes.oneOf(['default', 'elevated', 'outlined', 'ghost']),
  padding: PropTypes.oneOf(['none', 'sm', 'base', 'lg']),
  hoverable: PropTypes.bool,
  clickable: PropTypes.bool,
  header: PropTypes.node,
  footer: PropTypes.node,
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  onClick: PropTypes.func
};

export default Card;
