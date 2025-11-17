import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { auth } from '../../config/firebase';
import './Navigation.css';

/**
 * Navigation Component
 * Responsive navigation bar with mobile drawer
 * Features: hamburger menu, smooth transitions, accessibility
 */
const Navigation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Check admin status
  useEffect(() => {
    const checkAdmin = async () => {
      if (currentUser && auth.currentUser) {
        try {
          const tokenResult = await auth.currentUser.getIdTokenResult(true);
          setIsAdmin(tokenResult.claims.isAdmin === true);
        } catch (error) {
          console.error('Error checking admin status:', error);
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }
    };
    checkAdmin();
  }, [currentUser]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
      setIsMobileMenuOpen(false); // Close menu on logout
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const isActive = (path) => location.pathname === path;

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  // Hamburger icon component
  const HamburgerIcon = () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="24"
      height="24"
      aria-hidden="true"
    >
      <line x1="3" y1="12" x2="21" y2="12"></line>
      <line x1="3" y1="6" x2="21" y2="6"></line>
      <line x1="3" y1="18" x2="21" y2="18"></line>
    </svg>
  );

  // Close icon component
  const CloseIcon = () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      width="24"
      height="24"
      aria-hidden="true"
    >
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
  );

  return (
    <nav className="navigation" role="navigation" aria-label="Main navigation">
      <div className="nav-container">
        <div className="nav-brand">
          <Link to="/" onClick={closeMobileMenu}>
            <span className="brand-icon" aria-hidden="true">📧</span>
            <span className="brand-text">News Emailer</span>
          </Link>
        </div>

        {/* Mobile Menu Toggle Button */}
        <button
          className="nav-mobile-toggle"
          onClick={toggleMobileMenu}
          aria-expanded={isMobileMenuOpen}
          aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-controls="mobile-menu"
        >
          {isMobileMenuOpen ? <CloseIcon /> : <HamburgerIcon />}
        </button>

        {/* Navigation Links - Desktop and Mobile */}
        <div
          id="mobile-menu"
          className={`nav-links ${isMobileMenuOpen ? 'mobile-open' : ''}`}
        >
          {currentUser && (
            <Link 
              to="/" 
              className={`nav-link ${isActive('/') ? 'active' : ''}`}
              onClick={closeMobileMenu}
            >
              <span className="nav-icon" aria-hidden="true">🏠</span>
              Home
            </Link>
          )}
          <Link 
            to="/news" 
            className={`nav-link ${isActive('/news') ? 'active' : ''}`}
            onClick={closeMobileMenu}
          >
            <span className="nav-icon" aria-hidden="true">📰</span>
            News
          </Link>
          {currentUser && (
            <>
              <Link 
                to="/preferences" 
                className={`nav-link ${isActive('/preferences') ? 'active' : ''}`}
                onClick={closeMobileMenu}
              >
                <span className="nav-icon" aria-hidden="true">⚙️</span>
                Preferences
              </Link>
              <Link 
                to="/profile" 
                className={`nav-link ${isActive('/profile') ? 'active' : ''}`}
                onClick={closeMobileMenu}
              >
                <span className="nav-icon" aria-hidden="true">👤</span>
                Profile
              </Link>
              {isAdmin && (
                <Link 
                  to="/admin" 
                  className={`nav-link ${isActive('/admin') ? 'active' : ''}`}
                  onClick={closeMobileMenu}
                >
                  <span className="nav-icon" aria-hidden="true">🔐</span>
                  Admin
                </Link>
              )}
            </>
          )}

          {/* Mobile-only user section */}
          <div className="nav-user-mobile">
            {currentUser ? (
              <>
                <span className="user-email-mobile">{currentUser?.email}</span>
                <button onClick={handleLogout} className="logout-btn-mobile">
                  Logout
                </button>
              </>
            ) : (
              <Link to="/login" className="login-link-mobile" onClick={closeMobileMenu}>
                Login
              </Link>
            )}
          </div>
        </div>

        {/* Desktop User Section */}
        <div className="nav-user nav-user-desktop">
          {currentUser ? (
            <>
              <span className="user-email">{currentUser?.email}</span>
              <button onClick={handleLogout} className="logout-btn">
                Logout
              </button>
            </>
          ) : (
            <Link to="/login" className="login-link">
              Login
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div
          className="nav-overlay"
          onClick={closeMobileMenu}
          aria-hidden="true"
        />
      )}
    </nav>
  );
};

export default Navigation;
