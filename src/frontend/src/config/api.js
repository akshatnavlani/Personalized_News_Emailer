/**
 * Single source of truth for the backend origin (e.g. http://localhost:3000).
 * VITE_PREFERENCES_API_BASE_URL is the origin; VITE_API_BASE_URL is the news
 * API (origin + /api/news), so strip that suffix when it is all we have.
 */
export const API_ORIGIN = (
  import.meta.env.VITE_PREFERENCES_API_BASE_URL ||
  import.meta.env.VITE_API_BASE_URL?.replace(/\/api\/news\/?$/, '') ||
  'http://localhost:3000'
).replace(/\/$/, '');
