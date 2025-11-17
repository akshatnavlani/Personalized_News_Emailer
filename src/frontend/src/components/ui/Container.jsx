import PropTypes from 'prop-types';
import './Container.css';

/**
 * Responsive container component
 * Provides consistent max-width and padding across breakpoints
 */
const Container = ({ 
  size = 'default',
  fluid = false,
  noPadding = false,
  children,
  className = '',
  as = 'div',
  ...props 
}) => {
  const Component = as;
  const containerClasses = [
    'container',
    !fluid && `container-${size}`,
    fluid && 'container-fluid',
    noPadding && 'container-no-padding',
    className
  ].filter(Boolean).join(' ');

  return (
    <Component className={containerClasses} {...props}>
      {children}
    </Component>
  );
};

Container.propTypes = {
  size: PropTypes.oneOf(['sm', 'default', 'lg', 'xl']),
  fluid: PropTypes.bool,
  noPadding: PropTypes.bool,
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  as: PropTypes.elementType
};

export default Container;
