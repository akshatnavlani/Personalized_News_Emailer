import { useState } from 'react';
import PropTypes from 'prop-types';
import './DateRangePicker.css';

/**
 * DateRangePicker Component
 * Allows users to select a date range or time period for filtering articles
 */
const DateRangePicker = ({ onDateRangeChange, onRecentChange, loading = false }) => {
  const [mode, setMode] = useState('recent'); // 'recent' or 'range'
  const [hours, setHours] = useState(24);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [error, setError] = useState('');

  const handleModeChange = (newMode) => {
    setMode(newMode);
    setError('');
  };

  const handleRecentSubmit = (e) => {
    e.preventDefault();
    setError('');

    const hoursNum = parseInt(hours);
    if (isNaN(hoursNum) || hoursNum < 1 || hoursNum > 168) {
      setError('Hours must be between 1 and 168 (7 days)');
      return;
    }

    onRecentChange(hoursNum);
  };

  const handleRangeSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!startDate || !endDate) {
      setError('Both start and end dates are required');
      return;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start >= end) {
      setError('Start date must be before end date');
      return;
    }

    onDateRangeChange(start, end);
  };

  const handleQuickSelect = (hoursValue) => {
    setHours(hoursValue);
    onRecentChange(hoursValue);
  };

  return (
    <div className="date-range-picker">
      <div className="mode-selector">
        <button
          type="button"
          className={`mode-btn ${mode === 'recent' ? 'active' : ''}`}
          onClick={() => handleModeChange('recent')}
          disabled={loading}
        >
          ⏱️ Recent
        </button>
        <button
          type="button"
          className={`mode-btn ${mode === 'range' ? 'active' : ''}`}
          onClick={() => handleModeChange('range')}
          disabled={loading}
        >
          📅 Date Range
        </button>
      </div>

      {mode === 'recent' && (
        <div className="recent-selector">
          <div className="quick-select">
            <button
              type="button"
              className={`quick-btn ${hours === 1 ? 'active' : ''}`}
              onClick={() => handleQuickSelect(1)}
              disabled={loading}
            >
              1 Hour
            </button>
            <button
              type="button"
              className={`quick-btn ${hours === 6 ? 'active' : ''}`}
              onClick={() => handleQuickSelect(6)}
              disabled={loading}
            >
              6 Hours
            </button>
            <button
              type="button"
              className={`quick-btn ${hours === 24 ? 'active' : ''}`}
              onClick={() => handleQuickSelect(24)}
              disabled={loading}
            >
              24 Hours
            </button>
            <button
              type="button"
              className={`quick-btn ${hours === 168 ? 'active' : ''}`}
              onClick={() => handleQuickSelect(168)}
              disabled={loading}
            >
              7 Days
            </button>
          </div>

          <form onSubmit={handleRecentSubmit} className="custom-hours-form">
            <label htmlFor="hours-input">
              Custom Hours (1-168):
            </label>
            <div className="input-group">
              <input
                id="hours-input"
                type="number"
                min="1"
                max="168"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                disabled={loading}
                className="hours-input"
              />
              <button type="submit" disabled={loading} className="apply-btn">
                Apply
              </button>
            </div>
          </form>
        </div>
      )}

      {mode === 'range' && (
        <form onSubmit={handleRangeSubmit} className="date-range-form">
          <div className="date-input-group">
            <label htmlFor="start-date">Start Date:</label>
            <input
              id="start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              disabled={loading}
              max={new Date().toISOString().split('T')[0]}
            />
          </div>

          <div className="date-input-group">
            <label htmlFor="end-date">End Date:</label>
            <input
              id="end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              disabled={loading}
              max={new Date().toISOString().split('T')[0]}
            />
          </div>

          <button type="submit" disabled={loading} className="apply-btn">
            Apply Range
          </button>
        </form>
      )}

      {error && <div className="error-message">{error}</div>}
    </div>
  );
};

DateRangePicker.propTypes = {
  onDateRangeChange: PropTypes.func.isRequired,
  onRecentChange: PropTypes.func.isRequired,
  loading: PropTypes.bool
};

export default DateRangePicker;
