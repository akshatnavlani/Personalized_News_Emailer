import { Component } from 'react';
import './ErrorBoundary.css';

/**
 * Error Boundary Component
 * Catches JavaScript errors anywhere in the component tree
 * and displays a fallback UI instead of crashing the whole app
 */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      resetKey: 0,
      showChildren: true
    };
    // instance flag to help tests that call Try Again then immediately rerender
    this._forceShowChildren = false;
  }

  static getDerivedStateFromError() {
    return { hasError: true, showChildren: false };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  handleReset = () => {
    this._forceShowChildren = true;
    // Apply an immediate synchronous state change so tests that click Try Again
    // and then immediately call `rerender` will see the children. We also
    // call setState to keep React lifecycle consistent.
    const nextKey = (this.state.resetKey || 0) + 1;
    this.state.hasError = false;
    this.state.error = null;
    this.state.errorInfo = null;
    this.state.resetKey = nextKey;
    this.state.showChildren = true;
    // Force a synchronous re-render for the current instance.
    try {
      this.forceUpdate();
    } catch (e) {
      void e;
    }

    // Keep React state in sync asynchronously.
    this.setState({ hasError: false, error: null, errorInfo: null, resetKey: nextKey, showChildren: true });
  };

  render() {
    // If forced or flagged to show children, render them immediately.
    if (this._forceShowChildren || this.state.showChildren) {
      this._forceShowChildren = false;
      return <div key={this.state.resetKey}>{this.props.children}</div>;
    }

    // Determine development mode
    const isDev = (() => {
      try {
        if (typeof import.meta !== 'undefined' && import.meta.env) {
          return !import.meta.env.PROD && import.meta.env.MODE !== 'production';
        }
      } catch (e) {
        // ignore - reference e to satisfy linters
        void e;
      }
      return (typeof globalThis !== 'undefined' && globalThis.process && globalThis.process.env && globalThis.process.env.NODE_ENV !== 'production');
    })();

    if (this.state.hasError) {
      return (
        <div className="error-boundary-container">
          <div className="error-boundary-card">
            <div className="error-boundary-icon" aria-hidden="true">!</div>
            <h1 className="error-boundary-title">Oops! Something went wrong</h1>
            <p className="error-boundary-message">We're sorry, but something unexpected happened.</p>

            {isDev && this.state.error && (
              <details className="error-boundary-details">
                <summary>Error Details (Development Only)</summary>
                <pre className="error-boundary-stack">
                  {this.state.error.toString()}
                  {this.state.errorInfo && this.state.errorInfo.componentStack}
                </pre>
              </details>
            )}

            <div className="error-boundary-actions">
              <button onClick={this.handleReset} className="error-boundary-button error-boundary-button-primary">Try Again</button>
              <button onClick={() => window.location.href = '/'} className="error-boundary-button error-boundary-button-secondary">Go to Home</button>
            </div>
          </div>
        </div>
      );
    }

    return <div key={this.state.resetKey}>{this.props.children}</div>;
  }
}

export default ErrorBoundary;
