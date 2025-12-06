import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../hooks/useAuth';
import { usePreferences } from '../hooks/usePreferences';
import { usePerformanceMonitor } from '../hooks/usePerformanceMonitor';
import Navigation from '../components/navigation/Navigation';
import KeywordManager from '../components/preferences/KeywordManager';
import { getKeywordSuggestions } from '../utils/keywordSuggestions';
import { pauseSubscription, resumeSubscription } from '../services/preferencesService';
import './Preferences.css';

/**
 * Preferences Page Component
 * SM-20 Checkpoint 3: Integrated performance monitoring
 */
const Preferences = () => {
  const { currentUser } = useAuth();
  const {
    preferences: savedPreferences,
    categories: availableCategories,
    loading,
    saving,
    error,
    savePreferences,
    clearError
  } = usePreferences();

  // SM-20: Monitor preferences page performance
  usePerformanceMonitor({
    enabled: true,
    reportToBackend: true,
    onMetric: (name, value) => {
      console.debug(`[Preferences] Performance metric - ${name}: ${value}ms`);
    }
  });

  const [localPreferences, setLocalPreferences] = useState({
    categories: [],
    sources: [], // Source providers: hindustan_times, indian_express, etc.
    frequency: 'daily',
    deliveryTime: '08:00',
    keywords: [],
    articleCount: 10, // Default: 10 articles
    isSubscribed: true
  });
  
  // Providers in the default feed catalogue (src/backend/src/config/rssFeeds.js)
  const availableSources = [
    { id: 'hindustan_times', name: 'Hindustan Times' },
    { id: 'the_hindu', name: 'The Hindu' }
  ];
  const [message, setMessage] = useState({ type: '', text: '' });
  const [isPauseResumeLoading, setIsPauseResumeLoading] = useState(false);

  // Sync local state with saved preferences
  useEffect(() => {
    if (savedPreferences) {
      setLocalPreferences({
        categories: savedPreferences.categories || [],
        sources: Array.isArray(savedPreferences.sources) 
          ? savedPreferences.sources 
          : [],
        frequency: savedPreferences.frequency || 'daily',
        deliveryTime: savedPreferences.deliveryTime || '08:00',
        keywords: Array.isArray(savedPreferences.keywords) 
          ? savedPreferences.keywords
          : [],
        articleCount: savedPreferences.articleCount || 10,
        isSubscribed: savedPreferences.isSubscribed ?? true
      });
    }
  }, [savedPreferences]);

  // Clear messages after 5 seconds
  useEffect(() => {
    if (message.text) {
      const timer = setTimeout(() => {
        setMessage({ type: '', text: '' });
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  // Generate keyword suggestions based on selected categories
  const keywordSuggestions = useMemo(() => {
    return getKeywordSuggestions(localPreferences.categories, 8);
  }, [localPreferences.categories]);

  const handleCategoryToggle = (category) => {
    setLocalPreferences(prev => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter(c => c !== category)
        : [...prev.categories, category]
    }));
  };

  const handleSelectAll = () => {
    setLocalPreferences(prev => ({
      ...prev,
      categories: [...availableCategories]
    }));
  };

  const handleDeselectAll = () => {
    setLocalPreferences(prev => ({
      ...prev,
      categories: []
    }));
  };

  const handleSourceToggle = (sourceId) => {
    setLocalPreferences(prev => ({
      ...prev,
      sources: prev.sources.includes(sourceId)
        ? prev.sources.filter(s => s !== sourceId)
        : [...prev.sources, sourceId]
    }));
  };

  const handleSelectAllSources = () => {
    setLocalPreferences(prev => ({
      ...prev,
      sources: availableSources.map(s => s.id)
    }));
  };

  const handleDeselectAllSources = () => {
    setLocalPreferences(prev => ({
      ...prev,
      sources: []
    }));
  };

  const handleSave = async () => {
    setMessage({ type: '', text: '' });
    clearError();

    // Validate at least one category is selected
    if (localPreferences.categories.length === 0) {
      setMessage({ 
        type: 'error', 
        text: 'Please select at least one category.' 
      });
      return;
    }

    try {
      // Keywords are already an array from KeywordManager
      const prefsToSave = {
        ...localPreferences,
        keywords: localPreferences.keywords
      };

      await savePreferences(prefsToSave);

      setMessage({ 
        type: 'success', 
        text: 'Preferences saved successfully!' 
      });
    } catch (err) {
      console.error('Error saving preferences:', err);
      setMessage({ 
        type: 'error', 
        text: err.message || 'Failed to save preferences. Please try again.' 
      });
    }
  };

  const handlePauseSubscription = async () => {
    if (!currentUser?.uid) {
      setMessage({ type: 'error', text: 'User not authenticated' });
      return;
    }

    setIsPauseResumeLoading(true);
    setMessage({ type: '', text: '' });
    clearError();

    try {
      const result = await pauseSubscription(currentUser.uid);
      
      // Update local state
      setLocalPreferences(prev => ({
        ...prev,
        isSubscribed: false
      }));

      setMessage({ 
        type: 'success', 
        text: result.message || 'Subscription paused. You will not receive emails until you resume.' 
      });
    } catch (err) {
      console.error('Error pausing subscription:', err);
      setMessage({ 
        type: 'error', 
        text: err.message || 'Failed to pause subscription. Please try again.' 
      });
    } finally {
      setIsPauseResumeLoading(false);
    }
  };

  const handleResumeSubscription = async () => {
    if (!currentUser?.uid) {
      setMessage({ type: 'error', text: 'User not authenticated' });
      return;
    }

    setIsPauseResumeLoading(true);
    setMessage({ type: '', text: '' });
    clearError();

    try {
      const result = await resumeSubscription(currentUser.uid);
      
      // Update local state
      setLocalPreferences(prev => ({
        ...prev,
        isSubscribed: true
      }));

      setMessage({ 
        type: 'success', 
        text: result.message || 'Subscription resumed. You will receive emails as per your schedule.' 
      });
    } catch (err) {
      console.error('Error resuming subscription:', err);
      setMessage({ 
        type: 'error', 
        text: err.message || 'Failed to resume subscription. Please try again.' 
      });
    } finally {
      setIsPauseResumeLoading(false);
    }
  };

  // Format category name for display
  const formatCategoryName = (category) => {
    return category
      .split(/[-_]/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Show loading state while fetching categories or preferences
  if (loading && !availableCategories.length) {
    return (
      <>
        <Navigation />
        <div className="preferences-container">
          <div className="preferences-content">
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Loading preferences...</p>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <main id="main-content" className="preferences-container page page--narrow">
        <div className="preferences-content">
          <header className="preferences-header page-header">
            <span className="eyebrow">Your digest</span>
            <h1 className="page-title">Email Preferences</h1>
            <p className="page-lede">Customize your personalized news digest: what goes in, when it arrives and how long it is.</p>
          </header>

          {error && (
            <div className="message error" role="alert">
              {error}
            </div>
          )}

          <div className="preference-section">
            <h2>Categories <span className="section-count">{localPreferences.categories.length}/{availableCategories.length} selected</span></h2>
            <p className="section-description">
              Select the news categories you want to receive in your email
            </p>
            
            <div className="category-actions">
              <button 
                onClick={handleSelectAll} 
                className="action-btn"
                disabled={localPreferences.categories.length === availableCategories.length}
              >
                Select All
              </button>
              <button 
                onClick={handleDeselectAll} 
                className="action-btn"
                disabled={localPreferences.categories.length === 0}
              >
                Deselect All
              </button>
            </div>

            <div className="categories-grid">
              {availableCategories.map(category => (
                <label key={category} className="category-checkbox">
                  <input
                    type="checkbox"
                    checked={localPreferences.categories.includes(category)}
                    onChange={() => handleCategoryToggle(category)}
                  />
                  <span className="checkbox-custom"></span>
                  <span className="category-label">
                    {formatCategoryName(category)}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="preference-section">
            <h2>News Sources</h2>
            <p className="section-description">
              Select which news providers you want to receive articles from (leave empty for all sources)
            </p>
            
            <div className="category-actions">
              <button 
                onClick={handleSelectAllSources} 
                className="action-btn"
                disabled={localPreferences.sources.length === availableSources.length}
              >
                Select All
              </button>
              <button 
                onClick={handleDeselectAllSources} 
                className="action-btn"
                disabled={localPreferences.sources.length === 0}
              >
                Deselect All
              </button>
            </div>

            <div className="categories-grid">
              {availableSources.map(source => (
                <label key={source.id} className="category-checkbox">
                  <input
                    type="checkbox"
                    checked={localPreferences.sources.includes(source.id)}
                    onChange={() => handleSourceToggle(source.id)}
                  />
                  <span className="checkbox-custom"></span>
                  <span className="category-label">
                    {source.name}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="preference-section">
            <h2>Delivery Schedule</h2>
            <p className="section-description">
              Choose how often you want to receive emails
            </p>

            <div className="schedule-options">
              <div className="form-group">
                <label htmlFor="frequency">Frequency</label>
                <select
                  id="frequency"
                  value={localPreferences.frequency}
                  onChange={(e) => setLocalPreferences(prev => ({
                    ...prev,
                    frequency: e.target.value
                  }))}
                  className="form-select"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly (Monday)</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="deliveryTime">Delivery Time</label>
                <input
                  id="deliveryTime"
                  type="time"
                  value={localPreferences.deliveryTime}
                  onChange={(e) => setLocalPreferences(prev => ({
                    ...prev,
                    deliveryTime: e.target.value
                  }))}
                  className="form-input"
                />
              </div>
            </div>
          </div>

          <div className="preference-section">
            <h2>Article Count</h2>
            <p className="section-description">
              Choose how many news articles you want to receive in each email
            </p>

            <div className="article-count-options">
              <div className="preset-counts">
                {[5, 10, 15, 20, 25, 30].map(count => (
                  <button
                    key={count}
                    type="button"
                    className={`count-preset ${localPreferences.articleCount === count ? 'active' : ''}`}
                    onClick={() => setLocalPreferences(prev => ({
                      ...prev,
                      articleCount: count
                    }))}
                  >
                    {count} articles
                  </button>
                ))}
              </div>

              <div className="custom-count">
                <label htmlFor="customCount">
                  <strong>Custom</strong>
                  <span className="custom-count-description">
                    Enter a value between 1 and 50
                  </span>
                </label>
                <div className="custom-count-input">
                  <input
                    id="customCount"
                    type="number"
                    min="1"
                    max="50"
                    value={localPreferences.articleCount}
                    onChange={(e) => {
                      const value = parseInt(e.target.value) || 1;
                      const clampedValue = Math.max(1, Math.min(50, value));
                      setLocalPreferences(prev => ({
                        ...prev,
                        articleCount: clampedValue
                      }));
                    }}
                    className="form-input"
                  />
                  <span className="input-suffix">articles</span>
                </div>
              </div>
            </div>
          </div>

          <div className="preference-section">
            <h2>Keywords (Optional)</h2>
            <p className="section-description">
              Filter articles by specific keywords. Add up to 20 keywords to refine your news feed.
            </p>

            <KeywordManager
              keywords={localPreferences.keywords}
              onChange={(newKeywords) => setLocalPreferences(prev => ({
                ...prev,
                keywords: newKeywords
              }))}
              suggestions={keywordSuggestions}
              disabled={saving}
              maxKeywords={20}
              maxLength={50}
            />
          </div>

          <div className="preference-section">
            <h2>Subscription Status</h2>
            <p className="section-description">
              {localPreferences.isSubscribed 
                ? 'Your subscription is active. You will receive news emails based on your preferences.' 
                : 'Your subscription is paused. You will not receive any emails until you resume.'}
            </p>

            <div className="subscription-controls">
              <div className={`status-badge ${localPreferences.isSubscribed ? 'active' : 'paused'}`}>
                {localPreferences.isSubscribed ? 'Active' : 'Paused'}
              </div>

              {localPreferences.isSubscribed ? (
                <button
                  onClick={handlePauseSubscription}
                  disabled={isPauseResumeLoading || saving}
                  className="pause-btn"
                >
                  {isPauseResumeLoading ? 'Pausing...' : 'Pause Subscription'}
                </button>
              ) : (
                <button
                  onClick={handleResumeSubscription}
                  disabled={isPauseResumeLoading || saving}
                  className="resume-btn"
                >
                  {isPauseResumeLoading ? 'Resuming...' : 'Resume Subscription'}
                </button>
              )}
            </div>

            <p className="subscription-note">
              {localPreferences.isSubscribed 
                ? 'Pausing will temporarily stop all emails without losing your saved preferences.' 
                : 'Resume to start receiving personalized news emails again.'}
            </p>
          </div>

          {message.text && (
            <div className={`message ${message.type}`} role="status">
              {message.text}
            </div>
          )}

          <div className="actions">
            <span className="actions-summary">
              {localPreferences.categories.length === 0
                ? 'Pick at least one category to save'
                : `${localPreferences.categories.length} categories · ${localPreferences.frequency} at ${localPreferences.deliveryTime} · ${localPreferences.articleCount} articles`}
            </span>
            <button 
              onClick={handleSave} 
              disabled={saving || localPreferences.categories.length === 0}
              className="save-btn btn btn--primary"
            >
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </div>
      </main>
    </>
  );
};

export default Preferences;
