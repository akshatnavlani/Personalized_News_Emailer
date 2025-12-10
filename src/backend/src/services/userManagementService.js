const { getFirestore } = require('firebase-admin/firestore');
const admin = require('firebase-admin');

/**
 * User Management Service
 * Handles user listing, status management, and role operations for admin dashboard
 */
class UserManagementService {
  constructor() {
    this.db = null;
  }

  /**
   * Lazy initialization of Firestore
   * @returns {Firestore} Firestore instance
   */
  getDb() {
    if (!this.db) {
      this.db = getFirestore();
    }
    return this.db;
  }

  /**
   * Get all registered users with their status
   * @param {Object} options - Query options
   * @param {number} options.limit - Maximum number of users to return
   * @param {number} options.offset - Number of users to skip
   * @param {string} options.role - Filter by role (admin, user)
   * @param {boolean} options.emailVerified - Filter by email verification status
   * @param {boolean} options.disabled - Filter by disabled status
   * @returns {Promise<Object>} Users data with pagination info
   */
  async getAllUsers(options = {}) {
    try {
      const {
        limit = 100,
        offset = 0,
        role,
        emailVerified,
        disabled
      } = options;

      const db = this.getDb();
      let query = db.collection('users');

      // Apply role filter if specified
      if (role) {
        query = query.where('role', '==', role);
      }

      // Order by creation date (newest first)
      query = query.orderBy('createdAt', 'desc');

      // Apply pagination
      if (offset > 0) {
        query = query.offset(offset);
      }
      query = query.limit(limit);

      const snapshot = await query.get();

      // Get total count (for pagination)
      const totalCountSnapshot = await db.collection('users').count().get();
      const totalCount = totalCountSnapshot.data().count;

      // Process users
      const users = [];
      for (const doc of snapshot.docs) {
        const userData = doc.data();
        
        try {
          // Get auth data from Firebase Auth
          const userRecord = await admin.auth().getUser(doc.id);
          
          // Apply filters (if not applied at query level)
          if (emailVerified !== undefined && userRecord.emailVerified !== emailVerified) {
            continue;
          }
          if (disabled !== undefined && userRecord.disabled !== disabled) {
            continue;
          }

          users.push({
            uid: doc.id,
            email: userRecord.email,
            displayName: userData.displayName || userRecord.displayName || 'N/A',
            emailVerified: userRecord.emailVerified,
            disabled: userRecord.disabled,
            createdAt: userData.createdAt || userRecord.metadata.creationTime,
            lastLoginAt: userData.lastLoginAt || userRecord.metadata.lastSignInTime,
            role: userData.role || (userData.isAdmin ? 'admin' : 'user'),
            isAdmin: userData.isAdmin || false,
            photoURL: userRecord.photoURL || null,
            // Preferences info
            hasPreferences: userData.preferences ? true : false,
            isSubscribed: userData.preferences?.isSubscribed || false
          });
        } catch {
          // User exists in Firestore but not in Auth (shouldn't happen, but handle it)
          console.warn(`User ${doc.id} not found in Firebase Auth`);
          users.push({
            uid: doc.id,
            email: userData.email || 'N/A',
            displayName: userData.displayName || 'N/A',
            emailVerified: false,
            disabled: false,
            createdAt: userData.createdAt,
            lastLoginAt: userData.lastLoginAt,
            role: userData.role || 'user',
            isAdmin: userData.isAdmin || false,
            photoURL: null,
            hasPreferences: false,
            isSubscribed: false,
            authError: true
          });
        }
      }

      return {
        success: true,
        users,
        pagination: {
          total: totalCount,
          limit,
          offset,
          hasMore: offset + users.length < totalCount
        }
      };
    } catch (error) {
      console.error('Error fetching users:', error);
      throw new Error(`Failed to fetch users: ${error.message}`);
    }
  }

  /**
   * Get user details by UID
   * @param {string} uid - User ID
   * @returns {Promise<Object>} User details
   */
  async getUserById(uid) {
    try {
      const db = this.getDb();

      // Get Firestore data
      const userDoc = await db.collection('users').doc(uid).get();
      
      if (!userDoc.exists) {
        throw new Error('User not found in database');
      }

      const userData = userDoc.data();

      // Get Auth data
      const userRecord = await admin.auth().getUser(uid);

      // Get custom claims
      const customClaims = userRecord.customClaims || {};

      return {
        success: true,
        user: {
          uid,
          email: userRecord.email,
          displayName: userData.displayName || userRecord.displayName || 'N/A',
          emailVerified: userRecord.emailVerified,
          disabled: userRecord.disabled,
          createdAt: userData.createdAt || userRecord.metadata.creationTime,
          lastLoginAt: userData.lastLoginAt || userRecord.metadata.lastSignInTime,
          role: userData.role || (userData.isAdmin ? 'admin' : 'user'),
          isAdmin: userData.isAdmin || customClaims.isAdmin || false,
          photoURL: userRecord.photoURL || null,
          phoneNumber: userRecord.phoneNumber || null,
          // Preferences
          preferences: userData.preferences || null,
          // Custom claims
          customClaims,
          // Metadata
          metadata: {
            creationTime: userRecord.metadata.creationTime,
            lastSignInTime: userRecord.metadata.lastSignInTime,
            lastRefreshTime: userRecord.metadata.lastRefreshTime
          }
        }
      };
    } catch (error) {
      console.error(`Error fetching user ${uid}:`, error);
      throw new Error(`Failed to fetch user: ${error.message}`);
    }
  }

  /**
   * Search users by email or name
   * @param {string} searchTerm - Search term (email or name)
   * @param {number} limit - Maximum results
   * @returns {Promise<Object>} Search results
   */
  async searchUsers(searchTerm, limit = 20) {
    try {
      if (!searchTerm || searchTerm.trim().length === 0) {
        throw new Error('Search term is required');
      }

      const db = this.getDb();
      const normalizedSearch = searchTerm.toLowerCase().trim();
      const users = [];

      // Search by email (exact match and prefix)
      const emailQuery = db.collection('users')
        .where('email', '>=', normalizedSearch)
        .where('email', '<=', normalizedSearch + '\uf8ff')
        .limit(limit);

      const emailSnapshot = await emailQuery.get();
      
      for (const doc of emailSnapshot.docs) {
        const userData = doc.data();
        try {
          const userRecord = await admin.auth().getUser(doc.id);
          users.push({
            uid: doc.id,
            email: userRecord.email,
            displayName: userData.displayName || userRecord.displayName || 'N/A',
            emailVerified: userRecord.emailVerified,
            disabled: userRecord.disabled,
            role: userData.role || (userData.isAdmin ? 'admin' : 'user'),
            isAdmin: userData.isAdmin || false,
            matchType: 'email'
          });
        } catch {
          console.warn(`User ${doc.id} not found in Auth during search`);
        }
      }

      // If we haven't reached the limit, search by display name
      if (users.length < limit) {
        const nameQuery = db.collection('users')
          .where('displayName', '>=', normalizedSearch)
          .where('displayName', '<=', normalizedSearch + '\uf8ff')
          .limit(limit - users.length);

        const nameSnapshot = await nameQuery.get();
        
        for (const doc of nameSnapshot.docs) {
          // Skip if already added from email search
          if (users.some(u => u.uid === doc.id)) continue;

          const userData = doc.data();
          try {
            const userRecord = await admin.auth().getUser(doc.id);
            users.push({
              uid: doc.id,
              email: userRecord.email,
              displayName: userData.displayName || userRecord.displayName || 'N/A',
              emailVerified: userRecord.emailVerified,
              disabled: userRecord.disabled,
              role: userData.role || (userData.isAdmin ? 'admin' : 'user'),
              isAdmin: userData.isAdmin || false,
              matchType: 'name'
            });
          } catch {
            console.warn(`User ${doc.id} not found in Auth during search`);
          }
        }
      }

      return {
        success: true,
        users,
        count: users.length,
        searchTerm
      };
    } catch (error) {
      console.error('Error searching users:', error);
      throw new Error(`Failed to search users: ${error.message}`);
    }
  }

  /**
   * Get user statistics for admin dashboard
   * @returns {Promise<Object>} User statistics
   */
  /**
   * Cache for statistics to reduce Firebase reads
   * Statistics are cached for 5 minutes
   */
  _statisticsCache = null;
  _statisticsCacheTime = 0;
  _statisticsCacheTTL = 5 * 60 * 1000; // 5 minutes

  async getUserStatistics() {
    try {
      // Return cached statistics if still valid
      const now = Date.now();
      if (this._statisticsCache && (now - this._statisticsCacheTime) < this._statisticsCacheTTL) {
        console.log('Returning cached statistics (avoiding Firebase reads)');
        return this._statisticsCache;
      }

      const db = this.getDb();

      // OPTIMIZED: Fetch a sample of users and calculate stats from that
      // This dramatically reduces Firebase reads from ~5 count queries to 1 query
      const allUsersSnapshot = await db.collection('users')
        .orderBy('createdAt', 'desc')
        .limit(1000) // Limit to avoid excessive reads
        .get();

      let totalAdmins = 0;
      let recentUsers = 0;
      let monthlyUsers = 0;
      
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      // Calculate stats from fetched users
      allUsersSnapshot.docs.forEach(doc => {
        const userData = doc.data();
        if (userData.isAdmin) totalAdmins++;
        
        const createdAt = new Date(userData.createdAt);
        if (createdAt >= sevenDaysAgo) recentUsers++;
        if (createdAt >= thirtyDaysAgo) monthlyUsers++;
      });

      const totalUsers = allUsersSnapshot.size;

      // Get subscribed users count (still needs a count query)
      const subscribedSnapshot = await db.collection('newsPreferences')
        .where('isSubscribed', '==', true)
        .count()
        .get();
      const subscribedUsers = subscribedSnapshot.data().count;

      const result = {
        success: true,
        statistics: {
          totalUsers,
          totalAdmins,
          regularUsers: totalUsers - totalAdmins,
          subscribedUsers,
          unsubscribedUsers: totalUsers - subscribedUsers,
          recentUsers: {
            last7Days: recentUsers,
            last30Days: monthlyUsers
          },
          percentages: {
            admins: totalUsers > 0 ? ((totalAdmins / totalUsers) * 100).toFixed(2) : 0,
            subscribed: totalUsers > 0 ? ((subscribedUsers / totalUsers) * 100).toFixed(2) : 0
          }
        }
      };

      // Cache the result
      this._statisticsCache = result;
      this._statisticsCacheTime = now;
      console.log('Statistics cached for 5 minutes');

      return result;
    } catch (error) {
      console.error('Error fetching user statistics:', error);
      throw new Error(`Failed to fetch statistics: ${error.message}`);
    }
  }

  /**
   * Update user status (enable/disable account)
   * @param {string} uid - User ID
   * @param {boolean} disabled - Disable status
   * @returns {Promise<Object>} Update result
   */
  async updateUserStatus(uid, disabled) {
    try {
      // Update in Firebase Auth
      const userRecord = await admin.auth().updateUser(uid, { disabled });

      // Log the action
      const db = this.getDb();
      await db.collection('users').doc(uid).update({
        disabled,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      return {
        success: true,
        message: `User ${disabled ? 'disabled' : 'enabled'} successfully`,
        uid,
        disabled,
        // adminRoutes reads result.user.email for the audit log
        user: { uid, email: userRecord.email, disabled }
      };
    } catch (error) {
      console.error(`Error updating user status for ${uid}:`, error);
      throw new Error(`Failed to update user status: ${error.message}`);
    }
  }

  /**
   * Delete user account (soft delete - disable and mark for deletion)
   * @param {string} uid - User ID
   * @returns {Promise<Object>} Delete result
   */
  async deleteUser(uid) {
    try {
      const db = this.getDb();

      // Mark for deletion in Firestore
      await db.collection('users').doc(uid).update({
        markedForDeletion: true,
        deletionRequestedAt: admin.firestore.FieldValue.serverTimestamp(),
        disabled: true
      });

      // Disable in Auth
      const userRecord = await admin.auth().updateUser(uid, { disabled: true });

      // Note: Actual deletion should be done by a scheduled cleanup job
      // This prevents accidental immediate deletion

      return {
        success: true,
        message: 'User marked for deletion. Account will be permanently deleted in 30 days.',
        uid,
        user: { uid, email: userRecord.email }
      };
    } catch (error) {
      console.error(`Error deleting user ${uid}:`, error);
      throw new Error(`Failed to delete user: ${error.message}`);
    }
  }
}

module.exports = UserManagementService;
