import { memo, useCallback } from 'react';
import PropTypes from 'prop-types';
import './CategoryFilter.css';

/**
 * CategoryFilter Component
 * Displays a list of news categories for filtering
 * SM-20 Checkpoint 3: Optimized with React.memo and useCallback for performance
 */
const CategoryFilter = memo(({ categories, selectedCategory, onCategoryChange, loading = false }) => {
  const handleCategoryClick = useCallback((category) => {
    if (!loading) {
      onCategoryChange(category);
    }
  }, [loading, onCategoryChange]);

  return (
    <div className="category-filter" role="group" aria-label="Filter by section">
      <button
        className={`category-btn ${selectedCategory === 'all' ? 'active' : ''}`}
        aria-pressed={selectedCategory === 'all'}
        onClick={() => handleCategoryClick('all')}
        disabled={loading}
      >
        All News
      </button>
      
      {categories.map((category) => (
        <button
          key={category}
          className={`category-btn ${selectedCategory === category ? 'active' : ''}`}
          aria-pressed={selectedCategory === category}
          onClick={() => handleCategoryClick(category)}
          disabled={loading}
        >
          {formatCategoryName(category)}
        </button>
      ))}
    </div>
  );
});

CategoryFilter.displayName = 'CategoryFilter';

/**
 * Format category name for display
 */
const formatCategoryName = (category) => {
  return category.charAt(0).toUpperCase() + category.slice(1);
};

CategoryFilter.propTypes = {
  categories: PropTypes.arrayOf(PropTypes.string).isRequired,
  selectedCategory: PropTypes.string.isRequired,
  onCategoryChange: PropTypes.func.isRequired,
  loading: PropTypes.bool
};

export default CategoryFilter;
