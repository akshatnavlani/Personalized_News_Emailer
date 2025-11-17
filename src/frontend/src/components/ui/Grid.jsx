import PropTypes from 'prop-types';
import './Grid.css';

/**
 * Responsive 12-column grid system
 * Mobile-first with responsive breakpoints
 */
const Grid = ({ 
  columns = 12,
  gap = 'base',
  rowGap,
  columnGap,
  children,
  className = '',
  as = 'div',
  ...props 
}) => {
  const Component = as;
  const gridClasses = [
    'grid',
    `grid-cols-${columns}`,
    gap && !rowGap && !columnGap && `grid-gap-${gap}`,
    rowGap && `grid-row-gap-${rowGap}`,
    columnGap && `grid-col-gap-${columnGap}`,
    className
  ].filter(Boolean).join(' ');

  return (
    <Component className={gridClasses} {...props}>
      {children}
    </Component>
  );
};

Grid.propTypes = {
  columns: PropTypes.oneOf([1, 2, 3, 4, 6, 12]),
  gap: PropTypes.oneOf(['none', 'xs', 'sm', 'base', 'lg', 'xl']),
  rowGap: PropTypes.oneOf(['none', 'xs', 'sm', 'base', 'lg', 'xl']),
  columnGap: PropTypes.oneOf(['none', 'xs', 'sm', 'base', 'lg', 'xl']),
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  as: PropTypes.elementType
};

/**
 * Grid item component
 * Specify column span across breakpoints
 */
export const GridItem = ({ 
  span = 12,
  spanSm,
  spanMd,
  spanLg,
  spanXl,
  order,
  children,
  className = '',
  as = 'div',
  ...props 
}) => {
  const Component = as;
  const itemClasses = [
    'grid-item',
    `grid-span-${span}`,
    spanSm && `grid-span-sm-${spanSm}`,
    spanMd && `grid-span-md-${spanMd}`,
    spanLg && `grid-span-lg-${spanLg}`,
    spanXl && `grid-span-xl-${spanXl}`,
    order !== undefined && `grid-order-${order}`,
    className
  ].filter(Boolean).join(' ');

  return (
    <Component className={itemClasses} {...props}>
      {children}
    </Component>
  );
};

GridItem.propTypes = {
  span: PropTypes.number,
  spanSm: PropTypes.number,
  spanMd: PropTypes.number,
  spanLg: PropTypes.number,
  spanXl: PropTypes.number,
  order: PropTypes.number,
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  as: PropTypes.elementType
};

export default Grid;
