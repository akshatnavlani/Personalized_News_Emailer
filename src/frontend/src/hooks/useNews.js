import { useContext } from 'react';
import NewsContext from '../contexts/NewsContext';

/**
 * Custom hook to access News Context
 * Provides easy access to news state and methods
 * 
 * @returns {Object} News context value
 * @throws {Error} If used outside NewsProvider
 */
export const useNews = () => {
  const context = useContext(NewsContext);
  
  if (context === undefined) {
    throw new Error('useNews must be used within a NewsProvider');
  }
  
  return context;
};

export default useNews;
