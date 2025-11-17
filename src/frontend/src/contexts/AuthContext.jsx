import { createContext, useEffect, useState, useCallback, useRef } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebase';
import { getUserProfile, logoutUser } from '../services/authService';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const sessionTimeoutRef = useRef(null);

  // Session timeout in milliseconds (from env or default 30 minutes)
  const SESSION_TIMEOUT = (import.meta.env.VITE_SESSION_TIMEOUT_MINUTES || 30) * 60 * 1000;

  // Handle session timeout
  const handleSessionTimeout = useCallback(async () => {
    await auth.signOut();
    setCurrentUser(null);
    setUserProfile(null);
    // Notify the user about session expiration
    alert('Your session has expired. Please log in again.');
  }, []);

  // Reset session timeout
  const resetSessionTimeout = useCallback(() => {
    if (sessionTimeoutRef.current) {
      clearTimeout(sessionTimeoutRef.current);
    }

    sessionTimeoutRef.current = setTimeout(() => {
      handleSessionTimeout();
    }, SESSION_TIMEOUT);
  }, [SESSION_TIMEOUT, handleSessionTimeout]);

  // Track user activity for session management
  useEffect(() => {
    if (!currentUser) return;

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];

    // Add event listeners for user activity
    events.forEach(event => {
      window.addEventListener(event, resetSessionTimeout);
    });

    // Initialize timeout
    resetSessionTimeout();

    // Cleanup
    return () => {
      events.forEach(event => {
        window.removeEventListener(event, resetSessionTimeout);
      });
      if (sessionTimeoutRef.current) {
        clearTimeout(sessionTimeoutRef.current);
      }
    };
  }, [currentUser, resetSessionTimeout]);

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      
      if (user) {
        // Fetch user profile from Firestore
        const profileResult = await getUserProfile(user.uid);
        if (profileResult.success) {
          setUserProfile(profileResult.profile);
        }
      } else {
        setUserProfile(null);
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Logout function
  const logout = useCallback(async () => {
    try {
      // Clear session timeout
      if (sessionTimeoutRef.current) {
        clearTimeout(sessionTimeoutRef.current);
      }
      
      const result = await logoutUser();
      
      if (result.success) {
        setCurrentUser(null);
        setUserProfile(null);
      }
      
      return result;
    } catch (error) {
      console.error('Logout error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }, []);

  const value = {
    currentUser,
    userProfile,
    loading,
    isAuthenticated: !!currentUser,
    isEmailVerified: currentUser?.emailVerified || false,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
