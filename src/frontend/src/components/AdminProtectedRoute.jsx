import { Navigate } from 'react-router-dom';
import { useAdminAuth } from '../hooks/useAdminAuth';
import PropTypes from 'prop-types';

/**
 * AdminProtectedRoute Component
 * 
 * Route guard that ensures only authenticated admins can access wrapped routes.
 * Redirects non-admin users to login or unauthorized page.
 * 
 * Features:
 * - Checks authentication status
 * - Verifies admin privileges
 * - Handles loading states
 * - Redirects unauthorized users
 * 
 * @param {Object} props - Component props
 * @param {React.ReactNode} props.children - Child components to render if authorized
 * @param {string} [props.redirectTo='/admin/login'] - Redirect path for non-authenticated users
 * @param {string} [props.unauthorizedRedirect='/unauthorized'] - Redirect path for non-admin users
 */
const AdminProtectedRoute = ({ 
  children, 
  redirectTo = '/admin/login',
  unauthorizedRedirect = '/unauthorized'
}) => {
  const { isAuthenticated, isAdmin, loading } = useAdminAuth();

  // Show loading indicator while checking auth status
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  // Redirect to unauthorized page if authenticated but not admin
  if (!isAdmin) {
    return <Navigate to={unauthorizedRedirect} replace />;
  }

  // Render protected content if admin
  return children;
};

AdminProtectedRoute.propTypes = {
  children: PropTypes.node.isRequired,
  redirectTo: PropTypes.string,
  unauthorizedRedirect: PropTypes.string
};

export default AdminProtectedRoute;
