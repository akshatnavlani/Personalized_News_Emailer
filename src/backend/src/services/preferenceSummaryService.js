/**
 * PreferenceSummaryService - Formats user preferences for display in emails
 * 
 * Generates human-readable summaries of user preferences
 * for email footers and notifications
 */

/**
 * Format category name for display
 * @param {string} category - Category key
 * @returns {string} Formatted category name
 */
function formatCategoryName(category) {
  if (!category) return '';
  
  return category
    .split(/[-_]/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Escape user-supplied text before it goes into HTML. The digest template
 * renders the summary with {{{triple-stash}}}, so Handlebars won't escape it.
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generate preference summary for email footer
 * @param {Object} preferences - User preferences
 * @returns {string} HTML-formatted preference summary
 */
function generatePreferenceSummary(preferences) {
  if (!preferences) {
    return '';
  }

  const parts = [];

  // Categories summary
  if (preferences.categories && preferences.categories.length > 0) {
    const formattedCategories = preferences.categories
      .map(cat => escapeHtml(formatCategoryName(cat)))
      .join(', ');
    parts.push(`<strong>Categories:</strong> ${formattedCategories}`);
  }

  // Keywords summary
  if (preferences.keywords && Array.isArray(preferences.keywords) && preferences.keywords.length > 0) {
    const keywordList = preferences.keywords.slice(0, 5).map(escapeHtml).join(', ');
    const more = preferences.keywords.length > 5 ? ` (+${preferences.keywords.length - 5} more)` : '';
    parts.push(`<strong>Keywords:</strong> ${keywordList}${more}`);
  }

  // Frequency summary
  if (preferences.frequency) {
    const freqText = preferences.frequency === 'daily' ? 'Daily' : 
                     preferences.frequency === 'weekly' ? 'Weekly' : 
                     'As scheduled';
    parts.push(`<strong>Frequency:</strong> ${freqText}`);
  }

  return parts.join(' • ');
}

/**
 * Generate plain text preference summary
 * @param {Object} preferences - User preferences
 * @returns {string} Plain text preference summary
 */
function generatePlainTextSummary(preferences) {
  if (!preferences) {
    return '';
  }

  const parts = [];

  // Categories
  if (preferences.categories && preferences.categories.length > 0) {
    const formattedCategories = preferences.categories
      .map(cat => formatCategoryName(cat))
      .join(', ');
    parts.push(`Categories: ${formattedCategories}`);
  }

  // Keywords
  if (preferences.keywords && Array.isArray(preferences.keywords) && preferences.keywords.length > 0) {
    const keywordList = preferences.keywords.slice(0, 5).join(', ');
    const more = preferences.keywords.length > 5 ? ` (+${preferences.keywords.length - 5} more)` : '';
    parts.push(`Keywords: ${keywordList}${more}`);
  }

  // Frequency
  if (preferences.frequency) {
    const freqText = preferences.frequency === 'daily' ? 'Daily' : 
                     preferences.frequency === 'weekly' ? 'Weekly' : 
                     'As scheduled';
    parts.push(`Frequency: ${freqText}`);
  }

  return parts.join(' | ');
}

/**
 * Generate preference email footer HTML
 * @param {Object} preferences - User preferences
 * @param {string} unsubscribeUrl - URL to unsubscribe/update preferences
 * @returns {string} HTML footer with preferences
 */
function generatePreferenceFooter(preferences, unsubscribeUrl = '#') {
  const summary = generatePreferenceSummary(preferences);
  
  return `
    <div style="margin-top: 30px; padding-top: 20px; border-top: 2px solid #e5e7eb; font-size: 13px; color: #6b7280;">
      <p style="margin: 0 0 10px 0;">
        📧 <strong>Your Preferences:</strong> ${summary}
      </p>
      <p style="margin: 0;">
        <a href="${unsubscribeUrl}" style="color: #4f46e5; text-decoration: none;">Update Preferences</a> | 
        <a href="${unsubscribeUrl}" style="color: #6b7280; text-decoration: none;">Unsubscribe</a>
      </p>
    </div>
  `;
}

/**
 * Generate welcome message with preference details
 * @param {Object} preferences - User preferences
 * @returns {string} HTML welcome message
 */
function generateWelcomeMessage(preferences) {
  const keywordCount = preferences.keywords && Array.isArray(preferences.keywords) ? preferences.keywords.length : 0;
  
  let message = '<p style="font-size: 14px; color: #4b5563; margin: 15px 0;">Based on your preferences, here are your personalized news articles</p>';
  
  if (keywordCount > 0) {
    message += `<p style="font-size: 13px; color: #6b7280; margin: 10px 0;"><em>🔍 Filtered by your ${keywordCount} keyword${keywordCount > 1 ? 's' : ''}</em></p>`;
  }
  
  return message;
}

/**
 * Get article count recommendation based on categories and keywords
 * @param {Object} preferences - User preferences
 * @returns {number} Recommended article count
 */
function getRecommendedArticleCount(preferences) {
  if (!preferences) return 5;
  
  // If user has specified an article count preference, use it
  if (preferences.articleCount) {
    const userCount = parseInt(preferences.articleCount);
    if (!isNaN(userCount) && userCount >= 1 && userCount <= 50) {
      return userCount;
    }
  }
  
  // Otherwise, calculate based on categories and keywords
  const categoryCount = preferences.categories ? preferences.categories.length : 0;
  const hasKeywords = preferences.keywords && Array.isArray(preferences.keywords) && preferences.keywords.length > 0;
  
  // Return minimum 5 if no categories
  if (categoryCount === 0) return 5;
  
  // More categories = more articles
  let count = Math.min(categoryCount * 5, 20);
  
  // If keywords are used, fetch more to account for filtering
  if (hasKeywords) {
    count = Math.min(count + 10, 30);
  }
  
  return count;
}

/**
 * Validate preferences have minimum required data
 * @param {Object} preferences - User preferences
 * @returns {Object} Validation result with isValid and errors array
 */
function validatePreferencesForEmail(preferences) {
  const errors = [];
  
  if (!preferences) {
    errors.push('Preferences object is missing');
    return { isValid: false, errors };
  }
  
  // Check categories
  if (!Array.isArray(preferences.categories) || preferences.categories.length === 0) {
    errors.push('At least one category is required');
  }
  
  // Check subscription status
  if (preferences.isSubscribed === false) {
    errors.push('User is not subscribed to emails');
  }
  
  // Check frequency
  if (preferences.frequency && !['daily', 'weekly'].includes(preferences.frequency)) {
    errors.push('Frequency must be "daily" or "weekly"');
  }
  
  // Check keywords validation
  if (preferences.keywords) {
    if (!Array.isArray(preferences.keywords)) {
      errors.push('Keywords must be an array');
    } else {
      if (preferences.keywords.length > 20) {
        errors.push('Maximum 20 keywords allowed');
      }
      
      // Check each keyword length
      const longKeywords = preferences.keywords.filter(k => k.length > 50);
      if (longKeywords.length > 0) {
        errors.push('Each keyword must be 50 characters or less');
      }
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

module.exports = {
  escapeHtml,
  formatCategoryName,
  generatePreferenceSummary,
  generatePlainTextSummary,
  generatePreferenceFooter,
  generateWelcomeMessage,
  getRecommendedArticleCount,
  validatePreferencesForEmail
};
