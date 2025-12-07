/**
 * Digest rendering tests: buildDigestData, digestSubject and
 * renderDigestPreview against the real newsDigest.hbs template.
 * Nothing is sent; nodemailer is mocked so no transport is created.
 */
jest.mock('nodemailer');

const emailService = require('../../../../src/backend/src/services/emailService');
const { escapeHtml } = require('../../../../src/backend/src/services/preferenceSummaryService');

const user = { uid: 'user-123', email: 'reader@example.com', displayName: 'Reader' };

const makeArticles = (n) =>
  Array.from({ length: n }, (_, i) => ({
    title: `Headline ${i + 1}`,
    description: `Summary ${i + 1}`,
    link: `https://example.com/${i + 1}`,
    category: 'technology',
    source: 'The Hindu',
    pubDate: '7 Dec 2025'
  }));

describe('EmailService digest rendering', () => {
  const env = { ...process.env };

  beforeEach(() => {
    process.env.FRONTEND_URL = 'https://app.example.com';
    process.env.BACKEND_URL = 'https://api.example.com';
  });

  afterEach(() => {
    process.env = { ...env };
  });

  describe('buildDigestData', () => {
    test('requires uid and email', () => {
      expect(() => emailService.buildDigestData({ email: 'a@b.c' }, [], {})).toThrow(/uid and email/);
      expect(() => emailService.buildDigestData({ uid: 'x' }, [], {})).toThrow(/uid and email/);
    });

    test('falls back to the email local part when there is no display name', () => {
      const data = emailService.buildDigestData({ uid: 'u', email: 'jane.doe@example.com' }, [], {});
      expect(data.userName).toBe('jane.doe');
    });

    test('caps the digest at 10 articles', () => {
      const data = emailService.buildDigestData(user, makeArticles(15), {});
      expect(data.articles).toHaveLength(10);
      expect(data.articles[0].title).toBe('Headline 1');
    });

    test('reports keyword state for the template', () => {
      const withKw = emailService.buildDigestData(user, [], { keywords: ['ai', 'chips'] });
      expect(withKw.hasKeywords).toBe(true);
      expect(withKw.keywordCount).toBe(2);

      const without = emailService.buildDigestData(user, [], { keywords: 'not-an-array' });
      expect(without.hasKeywords).toBe(false);
      expect(without.keywordCount).toBe(0);
    });

    test('builds links from FRONTEND_URL and BACKEND_URL', () => {
      const data = emailService.buildDigestData(user, [], {});
      expect(data.unsubscribeUrl).toBe('https://api.example.com/api/user/unsubscribe/user-123');
      expect(data.preferencesUrl).toBe('https://app.example.com/preferences');
      expect(data.viewMoreUrl).toBe('https://app.example.com/news');
    });

    test('defaults frequency to daily and fills a delivery date', () => {
      const data = emailService.buildDigestData(user, [], {});
      expect(data.frequency).toBe('daily');
      expect(data.deliveryDate).toMatch(/\d{4}/);
    });
  });

  describe('digestSubject', () => {
    test.each([
      [{ frequency: 'weekly' }, /Weekly News Digest/],
      [{ frequency: 'daily' }, /Daily News Digest/],
      [{}, /Daily News Digest/]
    ])('%o -> %s', (prefs, expected) => {
      expect(emailService.digestSubject(prefs)).toMatch(expected);
    });
  });

  describe('renderDigestPreview', () => {
    test('renders articles, date and links into the real template', async () => {
      const prefs = { categories: ['technology'], frequency: 'weekly', keywords: [] };
      const { subject, html } = await emailService.renderDigestPreview(user, makeArticles(3), prefs);

      expect(subject).toMatch(/Weekly/);
      expect(html).toContain('Headline 1');
      expect(html).toContain('Headline 3');
      expect(html).toContain('href="https://example.com/2"');
      expect(html).toContain('https://api.example.com/api/user/unsubscribe/user-123');
      // Regression: the template used {{digestDate}}, which was never set
      const { deliveryDate } = emailService.buildDigestData(user, [], prefs);
      expect(html).toContain(deliveryDate);
    });

    test('shows the empty state when there are no articles', async () => {
      const { html } = await emailService.renderDigestPreview(user, [], { categories: ['world'] });
      expect(html).not.toContain('Headline');
      expect(html).toContain('Reader');
    });

    test('escapes article fields from RSS feeds', async () => {
      const articles = [{ ...makeArticles(1)[0], title: '<img src=x onerror=alert(1)>' }];
      const { html } = await emailService.renderDigestPreview(user, articles, {});
      expect(html).not.toContain('<img src=x onerror');
      expect(html).toContain('&lt;img src');
    });

    test('escapes user keywords in the preference summary', async () => {
      const prefs = { categories: ['india'], keywords: ['<script>alert(1)</script>'] };
      const { html } = await emailService.renderDigestPreview(user, [], prefs);
      expect(html).not.toContain('<script>alert(1)</script>');
      expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    });
  });

  describe('escapeHtml', () => {
    test('escapes the five HTML-significant characters', () => {
      expect(escapeHtml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
    });

    test('stringifies non-string input', () => {
      expect(escapeHtml(42)).toBe('42');
    });
  });
});
