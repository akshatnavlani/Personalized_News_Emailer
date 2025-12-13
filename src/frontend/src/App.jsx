import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { AdminAuthProvider } from './contexts/AdminAuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { NewsProvider } from './contexts/NewsContext';
import { useAuth } from './hooks/useAuth';
import { useAdminAuth } from './hooks/useAdminAuth';
import LoadingSpinner from './components/ui/LoadingSpinner';
import ScrollToTop from './components/navigation/ScrollToTop';
import './App.css';

// Lazy load route components
const LoginForm = lazy(() => import('./components/auth/LoginForm'));
const RegisterForm = lazy(() => import('./components/auth/RegisterForm'));
const ForgotPasswordForm = lazy(() => import('./components/auth/ForgotPasswordForm'));
const VerificationSuccess = lazy(() => import('./pages/VerificationSuccess'));
const Unsubscribe = lazy(() => import('./pages/Unsubscribe'));
const Profile = lazy(() => import('./pages/Profile'));
const Preferences = lazy(() => import('./pages/Preferences'));
const NewsFeed = lazy(() => import('./components/news/NewsFeed'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const Home = lazy(() => import('./pages/Home'));
const Landing = lazy(() => import('./pages/Landing'));
const DigestPreview = lazy(() => import('./pages/DigestPreview'));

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

// "/" shows the dashboard when signed in and the public landing page otherwise
function RootRoute() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="loading-container"><LoadingSpinner /></div>;
  }

  return isAuthenticated ? <Home /> : <Landing />;
}

function App() {
  return (
    <Router>
      <ScrollToTop />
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
                  path="/digest"
                  element={
                    <ProtectedRoute>
                      <DigestPreview />
                    </ProtectedRoute>
                  }
                />
                <Route path="/" element={<RootRoute />} />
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
