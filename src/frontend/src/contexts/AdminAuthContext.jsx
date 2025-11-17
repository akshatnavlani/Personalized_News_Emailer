import { createContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebase';
import PropTypes from 'prop-types';

const AdminAuthContext = createContext({});

/**
 * AdminAuthProvider
 * 
 * Provides admin-specific authentication context including:
 * - Admin verification through custom claims
 * - Admin user profile with role information
 * - Admin token management
 * - Admin-specific logout
 */
export const AdminAuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminProfile, setAdminProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /**
   * Check if user has admin privileges
   * Checks both Firebase Auth custom claims and forces token refresh
   */
  const checkAdminStatus = useCallback(async (user) => {
    if (!user) {
      setIsAdmin(false);
      setAdminProfile(null);
      return false;
    }

    try {
      // Force token refresh to get latest custom claims
      const tokenResult = await user.getIdTokenResult(true);
      
      // Check custom claims for admin status
      const hasAdminClaim = tokenResult.claims.isAdmin === true;
      
      setIsAdmin(hasAdminClaim);
      
      if (hasAdminClaim) {
        // Set admin profile with available information
        setAdminProfile({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || null,
          photoURL: user.photoURL || null,
          emailVerified: user.emailVerified,
          role: 'admin',
          customClaims: tokenResult.claims
        });
      } else {
        setAdminProfile(null);
      }
      
      return hasAdminClaim;
    } catch (error) {
      console.error('Error checking admin status:', error);
      setError(error.message);
      setIsAdmin(false);
      setAdminProfile(null);
      return false;
    }
  }, []);

  /**
   * Get fresh admin token
   * Forces token refresh to ensure latest permissions
   */
  const getAdminToken = useCallback(async () => {
    if (!currentUser) {
      throw new Error('No user logged in');
    }

    if (!isAdmin) {
      throw new Error('User is not an admin');
    }

    try {
      // Force refresh to get latest token with current claims
      const token = await currentUser.getIdToken(true);
      return token;
    } catch (error) {
      console.error('Error getting admin token:', error);
      throw error;
    }
  }, [currentUser, isAdmin]);

  /**
   * Verify admin token and status
   * Useful for re-verification before critical operations
   */
  const verifyAdminStatus = useCallback(async () => {
    if (!currentUser) {
      return { isAdmin: false, error: 'No user logged in' };
    }

    try {
      const hasAdmin = await checkAdminStatus(currentUser);
      return { isAdmin: hasAdmin, error: null };
    } catch (error) {
      return { isAdmin: false, error: error.message };
    }
  }, [currentUser, checkAdminStatus]);

  /**
   * Admin logout
   * Clears all admin state and signs out
   */
  const adminLogout = useCallback(async () => {
    try {
      await auth.signOut();
      setCurrentUser(null);
      setIsAdmin(false);
      setAdminProfile(null);
      setError(null);
      return { success: true };
    } catch (error) {
      console.error('Admin logout error:', error);
      return { success: false, error: error.message };
    }
  }, []);

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setLoading(true);
      
      if (user) {
        // Check if user is admin
        await checkAdminStatus(user);
      } else {
        setIsAdmin(false);
        setAdminProfile(null);
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, [checkAdminStatus]);

  // Provide context value
  const value = {
    // User state
    currentUser,
    isAdmin,
    adminProfile,
    loading,
    error,
    
    // Auth status
    isAuthenticated: !!currentUser,
    isAdminAuthenticated: !!currentUser && isAdmin,
    
    // Methods
    getAdminToken,
    verifyAdminStatus,
    checkAdminStatus: () => checkAdminStatus(currentUser),
    logout: adminLogout,
    
    // Helper getters
    adminEmail: adminProfile?.email || null,
    adminUid: adminProfile?.uid || null,
    adminDisplayName: adminProfile?.displayName || null
  };

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
};

AdminAuthProvider.propTypes = {
  children: PropTypes.node.isRequired
};

export default AdminAuthContext;
