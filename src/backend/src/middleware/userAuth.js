// Same singleton that config/firebase.js initialises at server start-up
const admin = require('firebase-admin');

/**
 * Owner-only guard for /api/user/...:uid routes.
 *
 * Verifies the Firebase ID token in `Authorization: Bearer <token>` and allows
 * the request only when the token's uid matches the :uid in the URL (or the
 * caller has the isAdmin custom claim). Prevents IDOR: without this, anyone who
 * knows or guesses a uid could read or change that user's preferences.
 */
const requireOwner = async (req, res, next) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Unauthorized: no token provided' });
  }

  let decoded;
  try {
    decoded = await admin.auth().verifyIdToken(header.slice('Bearer '.length));
  } catch {
    return res.status(401).json({ success: false, error: 'Unauthorized: invalid or expired token' });
  }

  if (decoded.uid !== req.params.uid && decoded.isAdmin !== true) {
    return res.status(403).json({ success: false, error: 'Forbidden: you can only access your own data' });
  }

  req.user = decoded;
  return next();
};

module.exports = { requireOwner };
