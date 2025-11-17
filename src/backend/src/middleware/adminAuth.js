const admin = require('firebase-admin');

/**
 * Admin Authentication Middleware
 * Verifies that the user has admin privileges via Firebase custom claims or isAdmin field
 * 
 * Setup Instructions:
 * 1. Set custom claim via Firebase Admin SDK:
 *    admin.auth().setCustomUserClaims(uid, { isAdmin: true })
 * 
 * 2. OR add isAdmin field to user document in Firestore users collection:
 *    db.collection('users').doc(uid).set({ isAdmin: true }, { merge: true })
 */

/**
 * Middleware to verify admin access
 * Checks Firebase Auth custom claims first, then falls back to Firestore user document
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
const verifyAdmin = async (req, res, next) => {
  try {
    // Get authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: No token provided'
      });
    }

    // Extract token
    const token = authHeader.split('Bearer ')[1];

    try {
      // Verify token and get user claims
      const decodedToken = await admin.auth().verifyIdToken(token);
      req.user = decodedToken;

      // Check for admin custom claim (primary method)
      if (decodedToken.isAdmin === true) {
        console.log(`✅ Admin access granted to ${decodedToken.uid} via custom claim`);
        return next();
      }

      // Fallback: Check Firestore user document for isAdmin field
      const db = admin.firestore();
      const userDoc = await db.collection('users').doc(decodedToken.uid).get();

      if (userDoc.exists && userDoc.data().isAdmin === true) {
        console.log(`✅ Admin access granted to ${decodedToken.uid} via Firestore document`);
        return next();
      }

      // User is authenticated but not an admin
      console.warn(`⚠️  Access denied: User ${decodedToken.uid} is not an admin`);
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Admin access required'
      });

    } catch (tokenError) {
      console.error('Token verification failed:', tokenError.message);
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: Invalid or expired token'
      });
    }

  } catch (error) {
    console.error('Error in admin auth middleware:', error);
    return res.status(500).json({
      success: false,
      message: 'Internal server error during authentication'
    });
  }
};

/**
 * Helper function to set admin privileges for a user
 * Can be called from a secure admin script or Cloud Function
 * 
 * @param {string} uid - User ID
 * @param {boolean} isAdmin - Admin status
 * @returns {Promise<Object>} Result object
 */
const setAdminStatus = async (uid, isAdmin = true) => {
  try {
    // Method 1: Set custom claim (recommended)
    await admin.auth().setCustomUserClaims(uid, { isAdmin });
    console.log(`✅ Set admin custom claim for user ${uid}: ${isAdmin}`);

    // Method 2: Also update Firestore for redundancy
    const db = admin.firestore();
    await db.collection('users').doc(uid).set(
      { isAdmin, updatedAt: new Date().toISOString() },
      { merge: true }
    );
    console.log(`✅ Updated admin status in Firestore for user ${uid}: ${isAdmin}`);

    return {
      success: true,
      message: `Admin status set to ${isAdmin} for user ${uid}`
    };
  } catch (error) {
    console.error('Error setting admin status:', error);
    throw new Error(`Failed to set admin status: ${error.message}`);
  }
};

/**
 * Helper function to check if a user is an admin
 * 
 * @param {string} uid - User ID
 * @returns {Promise<boolean>} True if user is admin
 */
const isUserAdmin = async (uid) => {
  try {
    // Check custom claim first
    const user = await admin.auth().getUser(uid);
    if (user.customClaims && user.customClaims.isAdmin === true) {
      return true;
    }

    // Fallback to Firestore
    const db = admin.firestore();
    const userDoc = await db.collection('users').doc(uid).get();
    if (userDoc.exists && userDoc.data().isAdmin === true) {
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error checking admin status:', error);
    return false;
  }
};

/**
 * Optional: Middleware for soft admin check (doesn't block, just adds flag)
 * Useful for endpoints that behave differently for admins vs regular users
 */
const checkAdminStatus = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split('Bearer ')[1];
      const decodedToken = await admin.auth().verifyIdToken(token);
      req.user = decodedToken;
      req.isAdmin = await isUserAdmin(decodedToken.uid);
    } else {
      req.isAdmin = false;
    }
  } catch {
    req.isAdmin = false;
  }
  
  next();
};

module.exports = {
  verifyAdmin,
  setAdminStatus,
  isUserAdmin,
  checkAdminStatus
};
