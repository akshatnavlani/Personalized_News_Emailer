import { useState } from 'react';
import { logoutUser } from '../services/authService';

/**
 * Custom hook for user logout
 */
export const useLogout = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const logout = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await logoutUser();
      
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

  return {
    logout,
    loading,
    error
  };
};

export default useLogout;
