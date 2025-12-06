import { useState, useRef, useEffect } from 'react';
import PropTypes from 'prop-types';
import './KeywordManager.css';

const KeywordManager = ({ 
  keywords = [], 
  onChange, 
  maxKeywords = 20, 
  maxLength = 50,
  suggestions = [],
  disabled = false 
}) => {
  const [inputValue, setInputValue] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  // Clear error after 3 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const validateKeyword = (keyword) => {
    const trimmed = keyword.trim();
    
    if (!trimmed) {
      return { valid: false, error: 'Keyword cannot be empty' };
    }
    
    if (trimmed.length > maxLength) {
      return { valid: false, error: `Keyword must be ${maxLength} characters or less` };
    }
    
    if (keywords.some(k => k.toLowerCase() === trimmed.toLowerCase())) {
      return { valid: false, error: 'This keyword already exists' };
    }
    
    if (keywords.length >= maxKeywords) {
      return { valid: false, error: `Maximum ${maxKeywords} keywords allowed` };
    }
    
    return { valid: true, keyword: trimmed };
  };

  const addKeyword = (keyword) => {
    const validation = validateKeyword(keyword);
    
    if (!validation.valid) {
      setError(validation.error);
      return false;
    }
    
    const newKeywords = [...keywords, validation.keyword];
    onChange(newKeywords);
    setInputValue('');
    setError('');
    return true;
  };

  const removeKeyword = (indexToRemove) => {
    const newKeywords = keywords.filter((_, index) => index !== indexToRemove);
    onChange(newKeywords);
    setError('');
  };

  const handleInputChange = (e) => {
    setInputValue(e.target.value);
    setError('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (inputValue.trim()) {
        addKeyword(inputValue);
      }
    } else if (e.key === 'Backspace' && !inputValue && keywords.length > 0) {
      // Remove last keyword if input is empty and backspace is pressed
      removeKeyword(keywords.length - 1);
    }
  };

  const handleAddClick = () => {
    if (inputValue.trim()) {
      addKeyword(inputValue);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    if (!disabled) {
      addKeyword(suggestion);
      inputRef.current?.focus();
    }
  };
  
  const getCharacterCount = () => {
    if (!inputValue) return null;
    const remaining = maxLength - inputValue.length;
    const isOverLimit = remaining < 0;
    return { remaining, isOverLimit };
  };

  return (
    <div className="keyword-manager">
      <div className="keyword-input-container">
        <div className="keyword-chips-wrapper">
          {keywords.map((keyword, index) => (
            <span key={index} className="keyword-chip">
              <span className="keyword-text">{keyword}</span>
              <button
                type="button"
                className="keyword-remove"
                onClick={() => removeKeyword(index)}
                disabled={disabled}
                aria-label={`Remove ${keyword}`}
              >
                ×
              </button>
            </span>
          ))}
          
          <input
            ref={inputRef}
            type="text"
            className="keyword-input"
            aria-label="Add keyword"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={keywords.length === 0 ? "Type a keyword and press Enter" : ""}
            disabled={disabled || keywords.length >= maxKeywords}
            maxLength={maxLength + 10} // Allow typing a bit more to show validation
          />
        </div>
        
        <button
          type="button"
          className="keyword-add-btn"
          onClick={handleAddClick}
          disabled={disabled || !inputValue.trim() || keywords.length >= maxKeywords}
          title="Add keyword"
        >
          +
        </button>
      </div>

      <div className="keyword-info">
        <div className="keyword-count">
          {keywords.length} / {maxKeywords} keywords
          {keywords.length >= maxKeywords && (
            <span className="limit-reached"> (limit reached)</span>
          )}
        </div>
        
        {getCharacterCount() && (
          <div className={`character-count ${getCharacterCount().isOverLimit ? 'over-limit' : ''}`}>
            {getCharacterCount().remaining} characters remaining
          </div>
        )}
      </div>

      {error && (
        <div className="keyword-error" role="alert">
          {error}
        </div>
      )}

      {suggestions && suggestions.length > 0 && keywords.length < maxKeywords && (
        <div className="keyword-suggestions">
          <div className="suggestions-label">Suggested keywords:</div>
          <div className="suggestions-list">
            {suggestions
              .filter(s => !keywords.some(k => k.toLowerCase() === s.toLowerCase()))
              .slice(0, 8)
              .map((suggestion, index) => (
                <button
                  key={index}
                  type="button"
                  className="suggestion-chip"
                  onClick={() => handleSuggestionClick(suggestion)}
                  disabled={disabled}
                >
                  {suggestion}
                </button>
              ))}
          </div>
        </div>
      )}

      <div className="keyword-tips">
        <strong>Tips:</strong> Press Enter to add a keyword, or Backspace to remove the last one. 
        Keywords are case-insensitive and duplicates are not allowed.
      </div>
    </div>
  );
};

KeywordManager.propTypes = {
  keywords: PropTypes.arrayOf(PropTypes.string),
  onChange: PropTypes.func.isRequired,
  maxKeywords: PropTypes.number,
  maxLength: PropTypes.number,
  suggestions: PropTypes.arrayOf(PropTypes.string),
  disabled: PropTypes.bool
};

export default KeywordManager;
