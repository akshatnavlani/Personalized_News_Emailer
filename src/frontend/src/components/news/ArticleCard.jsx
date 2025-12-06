import { memo } from 'react';
import PropTypes from 'prop-types';
import { formatArticleDate } from '../../services/newsService';
import './ArticleCard.css';

/**
 * ArticleCard Component
 * Displays a single news article with title, description, image, and metadata
 * SM-20 Checkpoint 3: Optimized with React.memo for performance
 */
const ArticleCard = memo(({ article, showSource = true }) => {
  const {
    title,
    description,
    link,
    pubDate,
    imageUrl,
    category,
    source = 'Unknown',
    sourceProvider = 'unknown',
    creator
  } = article;
  
  const image = imageUrl || article.image;

  const handleClick = () => {
    if (link) {
      window.open(link, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <article className="article-card" onClick={handleClick}>
      {image && (
        <div className="article-image">
          <img src={image} alt="" loading="lazy" decoding="async" />
        </div>
      )}

      <div className="article-content">
        <div className="article-header">
          {category && (
            <span className="article-category">{category}</span>
          )}
          {showSource && sourceProvider !== 'unknown' && (
            <span className="article-source-info source-badge" title={source}>
              <span className="source-name">{formatSourceProvider(sourceProvider)}</span>
            </span>
          )}
        </div>

        <h3 className="article-title">
          {link ? (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
            >
              {title}
            </a>
          ) : (
            title
          )}
        </h3>

        {description && (
          <p className="article-description">{description}</p>
        )}

        <div className="article-footer">
          <span className="article-date">
            {pubDate ? formatArticleDate(pubDate) : 'Unknown date'}
          </span>
          {creator && (
            <span className="article-creator">{creator}</span>
          )}
        </div>
      </div>
    </article>
  );
});

ArticleCard.displayName = 'ArticleCard';

/**
 * Format source provider name
 */
const formatSourceProvider = (provider) => {
  return provider
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

ArticleCard.propTypes = {
  article: PropTypes.shape({
    title: PropTypes.string.isRequired,
    description: PropTypes.string,
    link: PropTypes.string,
    pubDate: PropTypes.string,
    image: PropTypes.string,
    imageUrl: PropTypes.string,
    category: PropTypes.string,
    source: PropTypes.string,
    sourceProvider: PropTypes.string,
    creator: PropTypes.string
  }).isRequired,
  showSource: PropTypes.bool
};

export default ArticleCard;
