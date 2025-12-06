import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { auth } from '../../config/firebase';
import Icon from '../ui/Icon';
import ThemeToggle from '../ui/ThemeToggle';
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

  const links = [
    { to: '/', label: 'Home', icon: 'home', auth: true },
    { to: '/news', label: 'News', icon: 'newspaper', auth: false },
    { to: '/digest', label: 'Digest', icon: 'mail', auth: true },
    { to: '/preferences', label: 'Preferences', icon: 'sliders', auth: true },
    { to: '/profile', label: 'Profile', icon: 'user', auth: true },
    { to: '/admin', label: 'Admin', icon: 'shield', auth: true, admin: true }
  ].filter((l) => (!l.auth || currentUser) && (!l.admin || isAdmin));

  return (
    <nav className="navigation" role="navigation" aria-label="Main navigation">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <div className="nav-container">
        <div className="nav-brand">
          <Link to="/" onClick={closeMobileMenu} aria-label="Daily Brief home">
            <span className="brand-mark" aria-hidden="true">B</span>
            <span className="brand-text">Daily Brief</span>
          </Link>
        </div>

        <div
          id="mobile-menu"
          className={`nav-links ${isMobileMenuOpen ? 'mobile-open' : ''}`}
        >
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`nav-link ${isActive(l.to) ? 'active' : ''}`}
              aria-current={isActive(l.to) ? 'page' : undefined}
              onClick={closeMobileMenu}
            >
              <Icon name={l.icon} className="nav-icon" />
              {l.label}
            </Link>
          ))}

          {/* Mobile-only user section */}
          <div className="nav-user-mobile">
            {currentUser ? (
              <>
                <span className="user-email-mobile">{currentUser?.email}</span>
                <button onClick={handleLogout} className="logout-btn-mobile btn btn--ghost">
                  <Icon name="logout" /> Logout
                </button>
              </>
            ) : (
              <Link to="/login" className="login-link-mobile btn btn--ink" onClick={closeMobileMenu}>
                Login
              </Link>
            )}
          </div>
        </div>

        <div className="nav-actions">
          <ThemeToggle />

          {/* Desktop User Section */}
          <div className="nav-user nav-user-desktop">
            {currentUser ? (
              <>
                <span className="user-email" title={currentUser?.email}>{currentUser?.email}</span>
                <button onClick={handleLogout} className="logout-btn btn btn--ghost">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="login-link btn btn--ghost">
                  Login
                </Link>
                <Link to="/register" className="btn btn--ink">
                  Get started
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle Button */}
          <button
            className="nav-mobile-toggle"
            onClick={toggleMobileMenu}
            aria-expanded={isMobileMenuOpen}
            aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-controls="mobile-menu"
          >
            <Icon name={isMobileMenuOpen ? 'x' : 'menu'} size={22} />
          </button>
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
