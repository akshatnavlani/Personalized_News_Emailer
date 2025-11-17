import { useContext } from 'react';
import AdminAuthContext from '../contexts/AdminAuthContext';

/**
 * useAdminAuth Hook
 * 
 * Custom hook to access admin authentication context
 * Provides admin-specific auth state and methods
 * 
 * @returns {Object} Admin auth context
 * @throws {Error} If used outside AdminAuthProvider
 */
export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  
  if (!context) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider');
  }
  
  return context;
};

export default useAdminAuth;
