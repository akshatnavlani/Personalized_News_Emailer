import { useState } from 'react';
import { registerUser } from '../services/authService';

/**
 * Custom hook for user registration
 */
export const useRegister = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const register = async (email, password, displayName) => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const result = await registerUser(email, password, displayName);
      
      if (result.success) {
        setSuccess(true);
        return result;
      } else {
        setError(result.error);
        return result;
      }
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  const resetState = () => {
    setError(null);
    setSuccess(false);
    setLoading(false);
  };

  return {
    register,
    loading,
    error,
    success,
    resetState
  };
};

export default useRegister;
