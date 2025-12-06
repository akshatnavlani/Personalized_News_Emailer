import { Link } from 'react-router-dom';

/**
 * Unauthorized Component
 * 
 * Displayed when authenticated users try to access admin areas
 * without proper admin privileges.
 */
const Unauthorized = () => {
  return (
    <div className="admin-ui min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center">
        {/* Icon */}
        <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100">
          <svg
            className="h-8 w-8 text-red-600"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>

        {/* Title */}
        <h1 className="mt-6 text-3xl font-extrabold text-gray-900">
          Access Denied
        </h1>

        {/* Description */}
        <p className="mt-2 text-sm text-gray-600">
          You do not have permission to access this area.
          Admin privileges are required.
        </p>

        {/* Actions */}
        <div className="mt-8 space-y-3">
          <Link
            to="/"
            className="inline-flex items-center justify-center w-full px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Go to Home
          </Link>
          
          <Link
            to="/admin/login"
            className="inline-flex items-center justify-center w-full px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Admin Login
          </Link>
        </div>

        {/* Help Text */}
        <p className="mt-6 text-xs text-gray-500">
          If you believe you should have access, please contact your system administrator.
        </p>
      </div>
    </div>
  );
};

export default Unauthorized;
