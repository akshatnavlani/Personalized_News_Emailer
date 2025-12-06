import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navigation from '../components/navigation/Navigation';
import Icon from '../components/ui/Icon';
import { getLatestArticles, getCategories } from '../services/newsService';
import './Landing.css';

const STEPS = [
  { icon: 'sliders', title: 'Pick your beats', text: 'Choose from 12 categories, the publishers you trust and optional keywords like “ISRO” or “IPL”.' },
  { icon: 'clock', title: 'Set a delivery time', text: 'Daily or weekly, at the hour you actually read email, in your own timezone.' },
  { icon: 'mail', title: 'Read one tidy email', text: 'We fetch the feeds, drop duplicates and send the newest stories, nothing else.' }
];

/**
 * Public landing page for signed-out visitors. Shows live headlines from
 * the same API the digest uses, so the page doubles as a health check.
 */
const Landing = () => {
  const [headlines, setHeadlines] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    let cancelled = false;
    getLatestArticles({ limit: 1 })
      .then((res) => {
        if (cancelled || !res?.categories) return;
        const items = Object.values(res.categories).flat().filter((a) => a?.title);
        setHeadlines(items.slice(0, 6));
      })
      .catch(() => {});
    getCategories()
      .then((res) => !cancelled && setCategories(res?.categories || []))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <>
      <Navigation />
      <main id="main-content" className="landing">
        <section className="landing-hero page">
          <div className="landing-hero-copy">
            <span className="eyebrow">{today}</span>
            <h1 className="landing-title">
              The morning paper,
              <br />
              <em>edited for you.</em>
            </h1>
            <p className="landing-lede">
              Daily Brief reads Hindustan Times and The Hindu for you and emails one digest with only the
              categories and keywords you care about.
            </p>
            <div className="landing-ctas">
              <Link to="/register" className="btn btn--primary btn--lg">
                Create free account <Icon name="arrowRight" />
              </Link>
              <Link to="/news" className="btn btn--ghost btn--lg">
                Browse today&apos;s news
              </Link>
            </div>
            <p className="landing-note">
              Already subscribed? <Link to="/login">Sign in</Link>
            </p>
          </div>

          <aside className="landing-paper surface" aria-label="Today's headlines">
            <div className="paper-masthead">
              <span className="paper-name">Daily Brief</span>
              <span className="paper-date">Live from the feeds</span>
            </div>
            {headlines.length === 0 ? (
              <ul className="paper-list" aria-busy="true">
                {[0, 1, 2, 3].map((i) => (
                  <li key={i} className="paper-item paper-item--skeleton">
                    <span className="skeleton-line" />
                    <span className="skeleton-line skeleton-line--short" />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="paper-list">
                {headlines.map((a) => (
                  <li key={a.guid || a.link} className="paper-item">
                    <span className="paper-kicker">{a.category}</span>
                    <a href={a.link} target="_blank" rel="noopener noreferrer" className="paper-headline">
                      {a.title}
                    </a>
                    <span className="paper-source">{a.source}</span>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </section>

        <section className="landing-steps page" aria-labelledby="how-title">
          <h2 id="how-title" className="section-heading">How it works</h2>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s.title} className="step">
                <span className="step-num" aria-hidden="true">0{i + 1}</span>
                <Icon name={s.icon} size={22} className="step-icon" />
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {categories.length > 0 && (
          <section className="landing-categories page" aria-labelledby="cat-title">
            <h2 id="cat-title" className="section-heading">{categories.length} sections to choose from</h2>
            <ul className="category-cloud">
              {categories.map((c) => (
                <li key={c}>
                  <Link to="/news" className="chip">{c}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className="landing-footer page">
          <span>Daily Brief, a personalised news emailer.</span>
          <span>Headlines link to the original publishers.</span>
        </footer>
      </main>
    </>
  );
};

export default Landing;
