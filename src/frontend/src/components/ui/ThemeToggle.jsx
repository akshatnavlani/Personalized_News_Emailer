import { useEffect, useState } from 'react';
import Icon from './Icon';

const STORAGE_KEY = 'theme';

/** Theme currently in effect: explicit choice, else the OS preference. */
const getEffectiveTheme = () => {
  const explicit = document.documentElement.getAttribute('data-theme');
  if (explicit === 'light' || explicit === 'dark') return explicit;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

/**
 * Light/dark switch. Persists the choice in localStorage; index.html
 * re-applies it before first paint so there is no flash on reload.
 */
const ThemeToggle = () => {
  const [theme, setTheme] = useState(() =>
    typeof document === 'undefined' ? 'light' : getEffectiveTheme()
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* private mode: theme still applies for this visit */
    }
  };

  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label={label} title={label}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
    </button>
  );
};

export default ThemeToggle;
