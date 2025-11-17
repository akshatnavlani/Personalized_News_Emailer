import { useState } from 'react';
import { loginUser, loginWithGoogle } from '../services/authService';

/**
 * Custom hook for user login
 */
export const useLogin = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const login = async (email, password, rememberMe = true) => {
    setLoading(true);
    setError(null);

    try {
      const result = await loginUser(email, password, rememberMe);
      
      if (!result.success) {
        setError(result.error);
      }
      
      return result;
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogleProvider = async (rememberMe = true) => {
    setLoading(true);
    setError(null);

    try {
      const result = await loginWithGoogle(rememberMe);
      
      if (!result.success) {
        setError(result.error);
      }
      
      return result;
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  const resetState = () => {
    setError(null);
    setLoading(false);
  };

  return {
    login,
    loginWithGoogle: loginWithGoogleProvider,
    loading,
    error,
    resetState
  };
};

export default useLogin;
