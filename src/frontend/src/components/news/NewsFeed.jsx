import { useEffect, useState } from 'react';
import { useNews } from '../../hooks/useNews';
import { usePerformanceMonitor } from '../../hooks/usePerformanceMonitor';
import ArticleCard from './ArticleCard';
import CategoryFilter from './CategoryFilter';
import Navigation from '../navigation/Navigation';
import Icon from '../ui/Icon';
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

  const updated = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <Navigation />
      <main id="main-content" className="news-feed-container page">
        <header className="news-feed-header page-header">
          <div className="header-content">
            <div>
              <span className="eyebrow">Live from the feeds</span>
              <h1>Today&apos;s News</h1>
              <p className="header-subtitle">
                Headlines from Hindustan Times and The Hindu, cached for 15 minutes. Updated {updated}.
              </p>
            </div>
            <button
              className="refresh-btn btn btn--ghost"
              onClick={handleRefresh}
              disabled={loading}
            >
              <Icon name="refresh" className={loading ? 'spin' : ''} />
              {loading ? 'Loading...' : 'Refresh'}
            </button>
          </div>
        </header>

        <div className="feed-filters">
          <CategoryFilter
            categories={categories}
            selectedCategory={selectedCategory}
            onCategoryChange={handleCategoryChange}
            loading={loading}
          />

          {availableSources.length > 1 && (
            <div className="source-filter">
              <h3 className="filter-title">Source</h3>
              <div className="source-buttons" role="group" aria-label="Filter by source">
                <button
                  className={`source-btn ${selectedSource === 'all' ? 'active' : ''}`}
                  aria-pressed={selectedSource === 'all'}
                  onClick={() => handleSourceChange('all')}
                  disabled={loading}
                >
                  All sources
                </button>
                {availableSources.map((source) => (
                  <button
                    key={source}
                    className={`source-btn ${selectedSource === source ? 'active' : ''}`}
                    aria-pressed={selectedSource === source}
                    onClick={() => handleSourceChange(source)}
                    disabled={loading}
                  >
                    {formatSourceName(source)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="error-banner" role="alert">
            <Icon name="alert" className="error-icon" />
            <span className="error-text">{error}</span>
            <button className="error-close" onClick={clearError} aria-label="Dismiss error">
              <Icon name="x" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="loading-container" aria-busy="true">
            <div className="loading-spinner"></div>
            <p>Loading articles...</p>
          </div>
        ) : filteredArticles.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon" aria-hidden="true"><Icon name="inbox" size={40} /></div>
            <h2>No Articles Found</h2>
            <p>
              {selectedCategory !== 'all'
                ? `No articles available for ${selectedCategory}`
                : 'No articles available at the moment'}
            </p>
            <button className="reload-btn btn btn--ink" onClick={handleRefresh}>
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
      </main>
    </>
  );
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
