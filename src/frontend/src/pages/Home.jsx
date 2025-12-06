import { Link } from 'react-router-dom';
import Navigation from '../components/navigation/Navigation';
import EmailVerificationChecker from '../components/auth/EmailVerificationChecker';
import Icon from '../components/ui/Icon';
import { useAuth } from '../hooks/useAuth';
import { usePreferences } from '../hooks/usePreferences';
import { usePerformanceMonitor } from '../hooks/usePerformanceMonitor';
import './Home.css';

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

/** Signed-in dashboard: digest status at a glance plus the next actions. */
const Home = () => {
  const { currentUser, isEmailVerified } = useAuth();
  const { preferences, loading } = usePreferences();

  usePerformanceMonitor({ enabled: true, reportToBackend: true });

  const name = currentUser?.displayName || currentUser?.email?.split('@')[0];
  const hasPrefs = Boolean(preferences?.categories?.length);
  const paused = preferences && preferences.isSubscribed === false;

  return (
    <>
      <Navigation />
      <main id="main-content" className="page home">
        <header className="page-header home-header">
          <span className="eyebrow">Dashboard</span>
          <h1 className="page-title">
            {greeting()}, {name}
          </h1>
          <p className="page-lede">Hello, {name}! Here is how your next digest is set up.</p>
        </header>

        {!isEmailVerified && <EmailVerificationChecker user={currentUser} />}

        <section className="home-grid">
          <article className="home-card home-card--status surface" aria-labelledby="status-title">
            <div className="home-card-top">
              <h2 id="status-title">Your digest</h2>
              {preferences && (
                <span className={`pill ${paused ? 'pill--warn' : 'pill--ok'}`}>
                  {paused ? 'Paused' : 'Active'}
                </span>
              )}
            </div>

            {loading ? (
              <p>Loading your settings…</p>
            ) : hasPrefs ? (
              <dl className="digest-facts">
                <div>
                  <dt>Delivery</dt>
                  <dd>
                    {preferences.frequency === 'weekly' ? 'Weekly, Mondays' : 'Daily'} at{' '}
                    {preferences.deliveryTime || '08:00'}
                  </dd>
                </div>
                <div>
                  <dt>Articles</dt>
                  <dd>{preferences.articleCount || 10} per email</dd>
                </div>
                <div className="digest-facts-wide">
                  <dt>Sections</dt>
                  <dd className="chip-row">
                    {preferences.categories.map((c) => (
                      <span key={c} className="chip chip--static">{c}</span>
                    ))}
                  </dd>
                </div>
                {preferences.keywords?.length > 0 && (
                  <div className="digest-facts-wide">
                    <dt>Keywords</dt>
                    <dd>{preferences.keywords.join(', ')}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <p>
                You have not picked any sections yet. Choose a few and we will start sending your digest.
              </p>
            )}

            <div className="home-card-actions">
              <Link to="/preferences" className="btn btn--ink">
                <Icon name="sliders" /> {hasPrefs ? 'Edit preferences' : 'Set up my digest'}
              </Link>
              <Link to="/digest" className="btn btn--ghost">
                <Icon name="mail" /> Preview email
              </Link>
            </div>
          </article>

          <Link to="/news" className="home-card home-card--link surface">
            <Icon name="newspaper" size={24} className="home-card-icon" />
            <h2>Read today&apos;s news</h2>
            <p>Every section, refreshed every 15 minutes from the publishers&apos; RSS feeds.</p>
            <span className="home-card-more">
              Open the feed <Icon name="arrowRight" />
            </span>
          </Link>

          <Link to="/profile" className="home-card home-card--link surface">
            <Icon name="user" size={24} className="home-card-icon" />
            <h2>Account</h2>
            <p>Update your name, verify your email or change your password.</p>
            <span className="home-card-more">
              Manage account <Icon name="arrowRight" />
            </span>
          </Link>
        </section>
      </main>
    </>
  );
};

export default Home;
