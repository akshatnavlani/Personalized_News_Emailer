import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navigation from '../components/navigation/Navigation';
import Icon from '../components/ui/Icon';
import { useAuth } from '../hooks/useAuth';
import { getDigestPreview } from '../services/preferencesService';
import './DigestPreview.css';

/**
 * Shows the exact HTML email the scheduler would send next, rendered by the
 * backend from the same Handlebars template. The email is displayed in a
 * sandboxed iframe (no scripts, no same-origin access).
 */
const DigestPreview = () => {
  const { currentUser } = useAuth();
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [width, setWidth] = useState('desktop');

  const load = useCallback(async () => {
    if (!currentUser?.uid) return;
    setLoading(true);
    setError('');
    try {
      setPreview(await getDigestPreview(currentUser.uid));
    } catch (err) {
      setError(err.message || 'Could not build the preview');
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <Navigation />
      <main id="main-content" className="page digest-page">
        <header className="page-header digest-header">
          <div>
            <span className="eyebrow">Digest preview</span>
            <h1 className="page-title">Your next email</h1>
            <p className="page-lede">
              Built live from your preferences with the same feeds, deduplication and template the
              scheduler uses. Nothing is sent.
            </p>
          </div>
          <div className="digest-toolbar">
            <div className="segmented" role="group" aria-label="Preview width">
              <button
                type="button"
                aria-pressed={width === 'desktop'}
                onClick={() => setWidth('desktop')}
              >
                Desktop
              </button>
              <button
                type="button"
                aria-pressed={width === 'mobile'}
                onClick={() => setWidth('mobile')}
              >
                Mobile
              </button>
            </div>
            <button type="button" className="btn btn--ghost" onClick={load} disabled={loading}>
              <Icon name="refresh" /> {loading ? 'Building…' : 'Rebuild'}
            </button>
          </div>
        </header>

        {error && (
          <div className="digest-error" role="alert">
            <Icon name="alert" /> {error}
          </div>
        )}

        {preview && (
          <div className="digest-meta">
            <span>
              <strong>Subject:</strong> {preview.subject}
            </span>
            <span>
              <strong>{preview.articleCount}</strong> articles from {preview.categories.join(', ')}
            </span>
            {preview.usingDefaults && (
              <span className="digest-hint">
                Sample sections shown. <Link to="/preferences">Pick your own</Link>
              </span>
            )}
          </div>
        )}

        <div className={`digest-frame-wrap digest-frame-wrap--${width}`} aria-busy={loading}>
          {loading && !preview ? (
            <div className="digest-loading">
              <div className="spinner" />
              <p>Fetching feeds and rendering your email…</p>
            </div>
          ) : preview ? (
            <iframe
              title="Email digest preview"
              className="digest-frame"
              sandbox=""
              srcDoc={preview.html}
            />
          ) : null}
        </div>
      </main>
    </>
  );
};

export default DigestPreview;
