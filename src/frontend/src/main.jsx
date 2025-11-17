import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { validateAndReport } from './config/envValidator.js'

// Validate environment variables before mounting app
try {
  validateAndReport();
} catch (error) {
  console.error('Failed to validate environment:', error);
  // Still render app with error message
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
