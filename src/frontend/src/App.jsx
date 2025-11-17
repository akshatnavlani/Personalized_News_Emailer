import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { AdminAuthProvider } from './contexts/AdminAuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { NewsProvider } from './contexts/NewsContext';
import { useAuth } from './hooks/useAuth';
import { useAdminAuth } from './hooks/useAdminAuth';
import { usePerformanceMonitor } from './hooks/usePerformanceMonitor';
import LoadingSpinner from './components/ui/LoadingSpinner';
import Navigation from './components/navigation/Navigation';
import './App.css';

// Lazy load route components
const LoginForm = lazy(() => import('./components/auth/LoginForm'));
const RegisterForm = lazy(() => import('./components/auth/RegisterForm'));
const ForgotPasswordForm = lazy(() => import('./components/auth/ForgotPasswordForm'));
const VerificationSuccess = lazy(() => import('./pages/VerificationSuccess'));
const Unsubscribe = lazy(() => import('./pages/Unsubscribe'));
const Profile = lazy(() => import('./pages/Profile'));
const Preferences = lazy(() => import('./pages/Preferences'));
const EmailVerificationChecker = lazy(() => import('./components/auth/EmailVerificationChecker'));
const NewsFeed = lazy(() => import('./components/news/NewsFeed'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));

// Protected Route wrapper
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="loading-container"><LoadingSpinner /></div>;
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

// Admin Route wrapper
function AdminRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const { isAdmin, loading: adminLoading } = useAdminAuth();

  if (loading || adminLoading) {
    return <div className="loading-container"><LoadingSpinner /></div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
}

// Public Route wrapper (redirect to home if already logged in)
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="loading-container"><LoadingSpinner /></div>;
  }

  return !isAuthenticated ? children : <Navigate to="/" replace />;
}

// Home/Dashboard component (placeholder)
// SM-20 Checkpoint 3: Integrated performance monitoring
function Home() {
  const { currentUser, isEmailVerified } = useAuth();
  
  // SM-20: Monitor home page performance
  usePerformanceMonitor({
    enabled: true,
    reportToBackend: true,
    onMetric: (name, value) => {
      console.debug(`[Home] Performance metric - ${name}: ${value}ms`);
    }
  });
  
  return (
    <>
      <Navigation />
      <div className="home-container">
        <div className="home-content">
          <h1>Welcome to Personalized News Emailer</h1>
          <p>Hello, {currentUser?.displayName || currentUser?.email}!</p>
          
          {!isEmailVerified && (
            <EmailVerificationChecker user={currentUser} />
          )}
          
          <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p style={{ fontSize: '1.1rem', color: '#4a5568', textAlign: 'center', maxWidth: '600px', margin: '0 auto' }}>
              Get personalized news delivered directly to your inbox. Browse the latest articles, 
              customize your preferences, and never miss important updates.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

function App() {
  return (
    <Router>
      <ToastProvider>
        <AuthProvider>
          <NewsProvider>
            <Suspense fallback={<div className="loading-container"><LoadingSpinner /></div>}>
              <Routes>
                <Route
                  path="/login"
                  element={
                    <PublicRoute>
                      <LoginForm />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <PublicRoute>
                      <RegisterForm />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/forgot-password"
                  element={
                    <PublicRoute>
                      <ForgotPasswordForm />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/verify-success"
                  element={<VerificationSuccess />}
                />
                <Route
                  path="/unsubscribe"
                  element={<Unsubscribe />}
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/preferences"
                  element={
                    <ProtectedRoute>
                      <Preferences />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/news"
                  element={<NewsFeed />}
                />
                <Route
                  path="/admin"
                  element={
                    <AdminAuthProvider>
                      <AdminRoute>
                        <AdminDashboard />
                      </AdminRoute>
                    </AdminAuthProvider>
                  }
                />
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <Home />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </NewsProvider>
        </AuthProvider>
      </ToastProvider>
    </Router>
  );
}

export default App;
