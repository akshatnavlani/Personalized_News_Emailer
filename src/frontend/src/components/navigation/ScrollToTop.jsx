import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * React Router keeps the window's scroll position across client-side
 * navigation. Reset it when the path changes so each page opens at the top.
 */
export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
