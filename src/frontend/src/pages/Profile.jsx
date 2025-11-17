import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { usePerformanceMonitor } from '../hooks/usePerformanceMonitor';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Alert from '../components/ui/Alert';
import ChangePassword from '../components/ChangePassword';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import Skeleton from '../components/ui/Skeleton';
import Navigation from '../components/navigation/Navigation';
import { db, auth } from '../config/firebase';
import { doc as firestoreDoc, updateDoc as firestoreUpdateDoc } from 'firebase/firestore';
import { resendVerificationEmail } from '../services/authService';
import './Profile.css';

/**
 * Profile Page Component
 * Displays user information and allows profile editing
 * SM-20 Checkpoint 3: Integrated performance monitoring
 */
const Profile = () => {
  const { currentUser: user, userProfile, loading: authLoading, isAuthenticated } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Debug: Log auth context on every render
  console.log('[Profile] Render - Auth state:', {
    authLoading,
    isAuthenticated,
    hasUser: !!user,
    hasUserProfile: !!userProfile,
    userEmail: user?.email,
    userDisplayName: user?.displayName,
    profileDisplayName: userProfile?.displayName,
    emailVerified: user?.emailVerified,
    emailVerifiedType: typeof user?.emailVerified
  });

  // SM-20: Monitor profile page performance
  usePerformanceMonitor({
    enabled: true,
    reportToBackend: true,
    onMetric: (name, value) => {
      console.debug(`[Profile] Performance metric - ${name}: ${value}ms`);
    }
  });

  useEffect(() => {
    console.log('[Profile] Auth state:', { user: !!user, userProfile: !!userProfile });
    
    // Reload user to get latest emailVerified status
    const reloadUser = async () => {
      if (auth.currentUser) {
        try {
          await auth.currentUser.reload();
          console.log('[Profile] User reloaded, emailVerified:', auth.currentUser.emailVerified);
        } catch (error) {
          console.error('[Profile] Error reloading user:', error);
        }
      }
    };
    
    reloadUser();
    
    if (userProfile?.displayName) {
      setDisplayName(userProfile.displayName);
    } else if (user?.displayName) {
      setDisplayName(user.displayName);
    } else if (user?.email) {
      setDisplayName(user.email.split('@')[0]);
    }
  }, [user, userProfile]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      // Use firestore helpers (these are mocked in tests via vi.mock)
      const userRef = firestoreDoc(db, 'users', user.uid);
      await firestoreUpdateDoc(userRef, {
        displayName: displayName.trim()
      });

      setMessage({ type: 'success', text: 'Profile updated successfully!' });
      setIsEditing(false);
      
      // Force context to refresh
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (error) {
      console.error('Profile update error:', error);
      setMessage({ type: 'error', text: 'Failed to update profile. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setDisplayName(userProfile?.displayName || '');
    setIsEditing(false);
    setMessage({ type: '', text: '' });
  };

  const handleSendVerificationEmail = async () => {
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      await resendVerificationEmail();
      setMessage({ 
        type: 'success', 
        text: 'Verification email sent! Please check your inbox and spam folder.' 
      });
    } catch (error) {
      console.error('Send verification email error:', error);
      if (error.code === 'auth/too-many-requests') {
        setMessage({ 
          type: 'error', 
          text: 'Too many requests. Please try again in a few minutes.' 
        });
      } else {
        setMessage({ 
          type: 'error', 
          text: 'Failed to send verification email. Please try again.' 
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshVerificationStatus = async () => {
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      if (auth.currentUser) {
        await auth.currentUser.reload();
        console.log('[Profile] User reloaded, emailVerified:', auth.currentUser.emailVerified);
        
        if (auth.currentUser.emailVerified) {
          setMessage({ 
            type: 'success', 
            text: '✓ Email is verified! Refreshing page...' 
          });
          setTimeout(() => window.location.reload(), 1500);
        } else {
          setMessage({ 
            type: 'info', 
            text: 'Email is still not verified. Please check your inbox and click the verification link.' 
          });
        }
      }
    } catch (error) {
      console.error('Refresh verification status error:', error);
      setMessage({ 
        type: 'error', 
        text: 'Failed to refresh verification status. Please try again.' 
      });
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    
    try {
      let date;
      // Handle Firestore Timestamp
      if (timestamp.toDate) {
        date = timestamp.toDate();
      } 
      // Handle ISO string or number
      else if (typeof timestamp === 'string' || typeof timestamp === 'number') {
        date = new Date(timestamp);
      }
      // Already a Date object
      else if (timestamp instanceof Date) {
        date = timestamp;
      }
      else {
        return 'N/A';
      }
      
      // Check if date is valid
      if (isNaN(date.getTime())) {
        return 'N/A';
      }
      
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      console.error('[Profile] Error formatting date:', error);
      return 'N/A';
    }
  };

  // Show loading skeleton while auth is initializing
  if (authLoading) {
    console.log('[Profile] Showing loading skeleton - auth is initializing');
    return (
      <>
        <Navigation />
        <div className="profile-container">
          <Skeleton.ProfileCard />
        </div>
      </>
    );
  }

  // If not authenticated, redirect handled by ProtectedRoute
  if (!isAuthenticated || !user) {
    console.log('[Profile] No user found, should redirect');
    return (
      <>
        <Navigation />
        <div className="profile-container">
          <div className="profile-card">
            <p>Loading user data...</p>
          </div>
        </div>
      </>
    );
  }

  // If user exists but no profile, use fallback data
  const profile = userProfile || {
    displayName: user.displayName || user.email?.split('@')[0] || 'User',
    email: user.email,
    createdAt: user.metadata?.creationTime || new Date(),
    lastLogin: user.metadata?.lastSignInTime || new Date()
  };

  console.log('[Profile] Rendering profile with data:', profile);

  return (
    <>
      <Navigation />
      <div className="profile-container">
      <div className="profile-card">
        <div className="profile-header">
          <div className="profile-avatar">
            {user.photoURL ? (
              <img src={user.photoURL} alt="Profile" className="avatar-image" />
            ) : (
              <div className="avatar-placeholder">
                {(profile.displayName || user.email || '?')[0].toUpperCase()}
              </div>
            )}
          </div>
          <div className="profile-header-text">
            <h1 className="profile-title">My Profile</h1>
            <p className="profile-subtitle">Manage your account information and security settings</p>
          </div>
        </div>

        {!user.emailVerified && !message.text && (
          <Alert
            type="warning"
            message="⚠️ Your email is not verified. Some features may be limited. Please verify your email to unlock full access."
          />
        )}

        {message.text && (
          <Alert
            type={message.type}
            message={message.text}
            onClose={() => setMessage({ type: '', text: '' })}
          />
        )}

        <div className="profile-content">
          {isEditing ? (
            <form onSubmit={handleUpdateProfile} className="profile-edit-form">
              <Input
                label="Display Name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Enter your name"
                required
                disabled={loading}
              />

              <div className="profile-form-actions">
                <Button
                  type="submit"
                  variant="primary"
                  loading={loading}
                  disabled={loading || !displayName.trim()}
                >
                  Save Changes
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  disabled={loading}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <div className="profile-info">
              <div className="profile-field">
                <span className="profile-label">Display Name:</span>
                <span className="profile-value">{profile.displayName || 'Not set'}</span>
              </div>

              <div className="profile-field">
                <span className="profile-label">Email:</span>
                <span className="profile-value">{user.email}</span>
              </div>

              <div className="profile-field">
                <span className="profile-label">Email Verified:</span>
                <div className="profile-value-group">
                  <span className={`profile-value ${user.emailVerified ? 'verified' : 'unverified'}`}>
                    {user.emailVerified ? '✓ Verified' : '✗ Not Verified'}
                  </span>
                  <span className="profile-value" style={{ fontSize: '0.75rem', color: '#888', marginLeft: '0.5rem' }}>
                    (Raw: {String(user.emailVerified)})
                  </span>
                  {!user.emailVerified && (
                    <div className="verification-buttons">
                      <Button
                        variant="outline"
                        size="small"
                        onClick={handleSendVerificationEmail}
                        disabled={loading}
                        className="verify-email-btn"
                      >
                        Send Verification Email
                      </Button>
                      <Button
                        variant="outline"
                        size="small"
                        onClick={handleRefreshVerificationStatus}
                        disabled={loading}
                        className="verify-email-btn"
                      >
                        🔄 Check Status
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              <div className="profile-field">
                <span className="profile-label">Member Since:</span>
                <span className="profile-value">{formatDate(profile.createdAt)}</span>
              </div>

              <div className="profile-field">
                <span className="profile-label">Last Login:</span>
                <span className="profile-value">{formatDate(profile.lastLogin)}</span>
              </div>

              <div className="profile-field">
                <span className="profile-label">User ID:</span>
                <span className="profile-value profile-uid">{user.uid}</span>
              </div>

              <Button
                variant="primary"
                onClick={() => setIsEditing(true)}
                className="profile-edit-button"
              >
                Edit Profile
              </Button>
            </div>
          )}
        </div>

        {/* Change Password Section */}
        {!isEditing && <ChangePassword />}
        
        {/* Account Info Section */}
        {!isEditing && (
          <div className="profile-section">
            <h2 className="section-title">Account Information</h2>
            <div className="info-box">
              <p className="info-text">
                <strong>Profile Tab:</strong> Manage your personal account details, security settings, and login credentials.
              </p>
              <p className="info-text">
                <strong>Preferences Tab:</strong> Customize your news feed by selecting categories, sources, delivery schedule, and keywords.
              </p>
              <p className="info-text">
                Need help? Visit our <a href="/docs" className="info-link">documentation</a> or <a href="/support" className="info-link">contact support</a>.
              </p>
            </div>
          </div>
        )}
      </div>
      </div>
    </>
  );
};

export default Profile;
