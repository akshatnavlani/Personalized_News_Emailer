/**
 * Role Management Service
 * 
 * Handles admin role assignment and management using Firebase Auth custom claims
 * and Firestore as a fallback/supplementary storage.
 * 
 * Features:
 * - Promote users to admin role
 * - Demote admins to regular users
 * - Validate role changes
 * - Maintain role consistency across Auth and Firestore
 */

const { admin } = require('../config/firebase');

class RoleManagementService {
  constructor() {
    this.auth = admin.auth();
    this.db = admin.firestore();
    this.usersCollection = this.db.collection('users');
  }

  /**
   * Promote a user to admin role
   * @param {string} uid - User ID to promote
   * @param {string} promotedBy - UID of admin performing the promotion
   * @returns {Promise<Object>} - Updated user info
   */
  async promoteToAdmin(uid, promotedBy) {
    try {
      // Validate user exists
      const userRecord = await this.auth.getUser(uid);
      
      if (!userRecord) {
        throw new Error('User not found');
      }

      // Check if already admin
      const existingClaims = userRecord.customClaims || {};
      if (existingClaims.isAdmin === true) {
        throw new Error('User is already an admin');
      }

      // Prevent self-promotion (should be caught at route level, but double-check)
      if (uid === promotedBy) {
        throw new Error('Cannot promote yourself to admin');
      }

      // Set custom claims in Firebase Auth
      await this.auth.setCustomUserClaims(uid, {
        ...existingClaims,
        isAdmin: true
      });

      // Update Firestore document
      const userDocRef = this.usersCollection.doc(uid);
      await userDocRef.set({
        isAdmin: true,
        role: 'admin',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        roleChangedAt: admin.firestore.FieldValue.serverTimestamp(),
        roleChangedBy: promotedBy
      }, { merge: true });

      // Get updated user data
      const userDoc = await userDocRef.get();
      const userData = userDoc.data();

      return {
        uid,
        email: userRecord.email,
        isAdmin: true,
        role: 'admin',
        displayName: userRecord.displayName || null,
        photoURL: userRecord.photoURL || null,
        metadata: userData || {},
        roleChangedAt: userData?.roleChangedAt || null,
        roleChangedBy: promotedBy
      };
    } catch (error) {
      console.error('Error promoting user to admin:', error);
      
      if (error.code === 'auth/user-not-found') {
        throw new Error('User not found');
      }
      
      throw error;
    }
  }

  /**
   * Demote an admin to regular user
   * @param {string} uid - User ID to demote
   * @param {string} demotedBy - UID of admin performing the demotion
   * @returns {Promise<Object>} - Updated user info
   */
  async demoteFromAdmin(uid, demotedBy) {
    try {
      // Validate user exists
      const userRecord = await this.auth.getUser(uid);
      
      if (!userRecord) {
        throw new Error('User not found');
      }

      // Check if actually admin
      const existingClaims = userRecord.customClaims || {};
      if (existingClaims.isAdmin !== true) {
        throw new Error('User is not an admin');
      }

      // Prevent self-demotion
      if (uid === demotedBy) {
        throw new Error('Cannot demote yourself from admin');
      }

      // Check if this is the last admin
      const isLastAdmin = await this.isLastAdmin(uid);
      if (isLastAdmin) {
        throw new Error('Cannot demote the last admin. Promote another user first.');
      }

      // Remove admin from custom claims in Firebase Auth
      // eslint-disable-next-line no-unused-vars
      const { isAdmin, ...remainingClaims } = existingClaims;
      await this.auth.setCustomUserClaims(uid, remainingClaims);

      // Update Firestore document
      const userDocRef = this.usersCollection.doc(uid);
      await userDocRef.set({
        isAdmin: false,
        role: 'user',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        roleChangedAt: admin.firestore.FieldValue.serverTimestamp(),
        roleChangedBy: demotedBy
      }, { merge: true });

      // Get updated user data
      const userDoc = await userDocRef.get();
      const userData = userDoc.data();

      return {
        uid,
        email: userRecord.email,
        isAdmin: false,
        role: 'user',
        displayName: userRecord.displayName || null,
        photoURL: userRecord.photoURL || null,
        metadata: userData || {},
        roleChangedAt: userData?.roleChangedAt || null,
        roleChangedBy: demotedBy
      };
    } catch (error) {
      console.error('Error demoting admin to user:', error);
      
      if (error.code === 'auth/user-not-found') {
        throw new Error('User not found');
      }
      
      throw error;
    }
  }

  /**
   * Check if a user is the last remaining admin
   * @param {string} uid - User ID to check
   * @returns {Promise<boolean>} - True if this is the last admin
   */
  async isLastAdmin(uid) {
    try {
      // Query Firestore for all admins
      const adminsSnapshot = await this.usersCollection
        .where('isAdmin', '==', true)
        .where('markedForDeletion', '==', false)
        .get();

      // Count active admins (excluding the one being checked)
      let activeAdminCount = 0;
      adminsSnapshot.forEach(doc => {
        if (doc.id !== uid) {
          activeAdminCount++;
        }
      });

      // If no other active admins, this is the last one
      return activeAdminCount === 0;
    } catch (error) {
      console.error('Error checking last admin:', error);
      // Default to false to prevent accidental lockout
      return false;
    }
  }

  /**
   * Get user's current role information
   * @param {string} uid - User ID
   * @returns {Promise<Object>} - Role information
   */
  async getUserRole(uid) {
    try {
      const userRecord = await this.auth.getUser(uid);
      const customClaims = userRecord.customClaims || {};
      
      // Also check Firestore for consistency
      const userDoc = await this.usersCollection.doc(uid).get();
      const userData = userDoc.data() || {};

      return {
        uid,
        email: userRecord.email,
        authIsAdmin: customClaims.isAdmin === true,
        firestoreIsAdmin: userData.isAdmin === true,
        role: userData.role || 'user',
        roleChangedAt: userData.roleChangedAt || null,
        roleChangedBy: userData.roleChangedBy || null,
        consistent: (customClaims.isAdmin === true) === (userData.isAdmin === true)
      };
    } catch (error) {
      console.error('Error getting user role:', error);
      
      if (error.code === 'auth/user-not-found') {
        throw new Error('User not found');
      }
      
      throw error;
    }
  }

  /**
   * Get all admins in the system
   * @returns {Promise<Array>} - List of admin users
   */
  async getAllAdmins() {
    try {
      const adminsSnapshot = await this.usersCollection
        .where('isAdmin', '==', true)
        .where('markedForDeletion', '==', false)
        .get();

      const admins = [];
      
      for (const doc of adminsSnapshot.docs) {
        const userData = doc.data();
        
        try {
          const userRecord = await this.auth.getUser(doc.id);
          
          admins.push({
            uid: doc.id,
            email: userRecord.email,
            displayName: userRecord.displayName || null,
            photoURL: userRecord.photoURL || null,
            disabled: userRecord.disabled || false,
            isAdmin: true,
            role: 'admin',
            roleChangedAt: userData.roleChangedAt || null,
            roleChangedBy: userData.roleChangedBy || null,
            createdAt: userData.createdAt || null
          });
        } catch (error) {
          // Skip users that no longer exist in Auth
          console.warn(`Skipping user ${doc.id} - not found in Auth:`, error.message);
        }
      }

      return admins;
    } catch (error) {
      console.error('Error getting all admins:', error);
      throw new Error('Failed to retrieve admin list');
    }
  }

  /**
   * Sync role between Auth custom claims and Firestore
   * Useful for fixing inconsistencies
   * @param {string} uid - User ID to sync
   * @returns {Promise<Object>} - Sync result
   */
  async syncUserRole(uid) {
    try {
      const userRecord = await this.auth.getUser(uid);
      const customClaims = userRecord.customClaims || {};
      const authIsAdmin = customClaims.isAdmin === true;

      const userDoc = await this.usersCollection.doc(uid).get();
      const userData = userDoc.data() || {};
      const firestoreIsAdmin = userData.isAdmin === true;

      if (authIsAdmin === firestoreIsAdmin) {
        return {
          uid,
          status: 'consistent',
          isAdmin: authIsAdmin,
          message: 'Role is already consistent between Auth and Firestore'
        };
      }

      // Prefer Auth as source of truth
      await this.usersCollection.doc(uid).set({
        isAdmin: authIsAdmin,
        role: authIsAdmin ? 'admin' : 'user',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        roleSyncedAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });

      return {
        uid,
        status: 'synced',
        isAdmin: authIsAdmin,
        message: `Firestore updated to match Auth (isAdmin: ${authIsAdmin})`
      };
    } catch (error) {
      console.error('Error syncing user role:', error);
      throw new Error('Failed to sync user role');
    }
  }

  /**
   * Batch sync all user roles
   * Useful for maintenance or after bulk operations
   * @returns {Promise<Object>} - Sync summary
   */
  async syncAllRoles() {
    try {
      const usersSnapshot = await this.usersCollection.get();
      
      const results = {
        total: usersSnapshot.size,
        synced: 0,
        consistent: 0,
        errors: 0,
        details: []
      };

      for (const doc of usersSnapshot.docs) {
        try {
          const result = await this.syncUserRole(doc.id);
          
          if (result.status === 'synced') {
            results.synced++;
          } else if (result.status === 'consistent') {
            results.consistent++;
          }
          
          results.details.push(result);
        } catch (error) {
          results.errors++;
          results.details.push({
            uid: doc.id,
            status: 'error',
            message: error.message
          });
        }
      }

      return results;
    } catch (error) {
      console.error('Error syncing all roles:', error);
      throw new Error('Failed to sync all user roles');
    }
  }
}

module.exports = new RoleManagementService();
