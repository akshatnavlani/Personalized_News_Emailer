import { useEffect, useState } from 'react';
import { useNews } from '../../hooks/useNews';
import { usePerformanceMonitor } from '../../hooks/usePerformanceMonitor';
import ArticleCard from './ArticleCard';
import CategoryFilter from './CategoryFilter';
import Navigation from '../navigation/Navigation';
import './NewsFeed.css';

/**
 * NewsFeed Component
 * Main news feed display with filtering capabilities
 * SM-20 Checkpoint 3: Integrated performance monitoring
 */
const NewsFeed = () => {
  const {
    articles,
    categories,
    selectedCategory,
    loading,
    error,
    fetchLatestArticles,
    fetchArticlesByCategory,
    setSelectedCategory,
    clearError,
    refresh
  } = useNews();

  const [selectedSource, setSelectedSource] = useState('all');
  const [availableSources, setAvailableSources] = useState([]);

  // SM-20: Monitor news feed performance
  usePerformanceMonitor({
    enabled: true,
    reportToBackend: true,
    onMetric: (name, value) => {
      console.debug(`[NewsFeed] Performance metric - ${name}: ${value}ms`);
    }
  });

  // Load latest articles on mount
  useEffect(() => {
    fetchLatestArticles();
  }, [fetchLatestArticles]);

  // Extract unique sources from articles
  useEffect(() => {
    if (articles && articles.length > 0) {
      const sources = [...new Set(articles.map(article => article.sourceProvider).filter(Boolean))];
      setAvailableSources(sources.sort());
    }
  }, [articles]);

  const handleCategoryChange = async (category) => {
    setSelectedCategory(category);
    
    if (category === 'all') {
      await fetchLatestArticles();
    } else {
      await fetchArticlesByCategory(category);
    }
  };

  const handleRefresh = async () => {
    await refresh();
  };

  const handleSourceChange = (source) => {
    setSelectedSource(source);
  };

  // Filter articles by selected source
  const filteredArticles = selectedSource === 'all' 
    ? articles 
    : articles.filter(article => article.sourceProvider === selectedSource);

  return (
    <>
      <Navigation />
      <div className="news-feed-container">
        <header className="news-feed-header">
          <div className="header-content">
            <h1>📰 News Feed</h1>
            <button 
              className="refresh-btn" 
              onClick={handleRefresh}
              disabled={loading}
            >
              {loading ? '⟳ Loading...' : '↻ Refresh'}
            </button>
          </div>
          <p className="header-subtitle">
            Stay updated with the latest news from around the world
          </p>
        </header>

      <CategoryFilter
        categories={categories}
        selectedCategory={selectedCategory}
        onCategoryChange={handleCategoryChange}
        loading={loading}
      />

      {availableSources.length > 0 && (
        <div className="source-filter">
          <h3 className="filter-title">Filter by Source</h3>
          <div className="source-buttons">
            <button
              className={`source-btn ${selectedSource === 'all' ? 'active' : ''}`}
              onClick={() => handleSourceChange('all')}
              disabled={loading}
            >
              📰 All Sources
            </button>
            {availableSources.map((source) => (
              <button
                key={source}
                className={`source-btn ${selectedSource === source ? 'active' : ''}`}
                onClick={() => handleSourceChange(source)}
                disabled={loading}
              >
                {getSourceIcon(source)} {formatSourceName(source)}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="error-banner">
          <span className="error-icon">⚠️</span>
          <span className="error-text">{error}</span>
          <button className="error-close" onClick={clearError}>
            ✕
          </button>
        </div>
      )}

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading articles...</p>
        </div>
      ) : filteredArticles.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h2>No Articles Found</h2>
          <p>
            {selectedCategory !== 'all' 
              ? `No articles available for ${selectedCategory}`
              : 'No articles available at the moment'}
          </p>
          <button className="reload-btn" onClick={handleRefresh}>
            Try Again
          </button>
        </div>
      ) : (
        <>
          <div className="articles-meta">
            <p className="articles-count">
              Showing <strong>{filteredArticles.length}</strong> article{filteredArticles.length !== 1 ? 's' : ''}
              {selectedCategory !== 'all' && ` in ${selectedCategory}`}
              {selectedSource !== 'all' && ` from ${formatSourceName(selectedSource)}`}
            </p>
          </div>

          <div className="articles-grid">
            {filteredArticles.map((article, index) => (
              <ArticleCard
                key={article.guid || article.link || index}
                article={article}
                showSource={true}
              />
            ))}
          </div>
        </>
      )}
      </div>
    </>
  );
};

/**
 * Get icon for source provider
 */
const getSourceIcon = (source) => {
  if (source === 'hindustan_times') return '📰';
  if (source === 'indian_express') return '📄';
  if (source === 'the_hindu') return '📋';
  return '📑';
};

/**
 * Format source name for display
 */
const formatSourceName = (source) => {
  return source
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export default NewsFeed;
