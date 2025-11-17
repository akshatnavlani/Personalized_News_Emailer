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
    <div className="category-filter">
      <button
        className={`category-btn ${selectedCategory === 'all' ? 'active' : ''}`}
        onClick={() => handleCategoryClick('all')}
        disabled={loading}
      >
        📰 All News
      </button>
      
      {categories.map((category) => (
        <button
          key={category}
          className={`category-btn ${selectedCategory === category ? 'active' : ''}`}
          onClick={() => handleCategoryClick(category)}
          disabled={loading}
        >
          {getCategoryIcon(category)} {formatCategoryName(category)}
        </button>
      ))}
    </div>
  );
});

CategoryFilter.displayName = 'CategoryFilter';

/**
 * Get icon for category
 */
const getCategoryIcon = (category) => {
  const icons = {
    astrology: '⭐',
    business: '💼',
    cities: '🏙️',
    cricket: '🏏',
    education: '📚',
    entertainment: '🎬',
    india: '🇮🇳',
    lifestyle: '✨',
    opinion: '💭',
    sports: '⚽',
    technology: '💻',
    world: '🌍',
    general: '🌍',
    science: '🔬',
    health: '🏥',
    politics: '🏛️',
  };
  
  return icons[category] || '📄';
};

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
