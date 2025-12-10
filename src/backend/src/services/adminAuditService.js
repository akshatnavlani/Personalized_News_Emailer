/**
 * Admin Audit Service
 * 
 * Handles logging of all admin actions for security and compliance.
 * Provides comprehensive audit trail for administrative operations.
 * 
 * Features:
 * - Log admin actions with full context
 * - Query audit logs with filtering
 * - Track role changes, user modifications, system changes
 * - Automatic metadata collection (IP, user agent, timestamp)
 */

const { admin } = require('../config/firebase');

class AdminAuditService {
  constructor() {
    this.db = admin.firestore();
    this.auditCollection = this.db.collection('adminAuditLogs');
  }

  /**
   * Log an admin action
   * @param {Object} params - Action parameters
   * @param {string} params.adminUid - UID of admin performing action
   * @param {string} params.adminEmail - Email of admin
   * @param {string} params.action - Action type (e.g., 'user.status.update')
   * @param {string} params.targetType - Type of target (e.g., 'user', 'newsSource')
   * @param {string} params.targetId - ID of affected resource
   * @param {Object} params.changes - Object describing what changed
   * @param {Object} params.metadata - Additional context (IP, user agent, etc.)
   * @param {string} params.status - Action status ('success', 'failure', 'partial')
   * @param {string} [params.errorMessage] - Error message if action failed
   * @returns {Promise<string>} - Document ID of audit log
   */
  async logAction({
    adminUid,
    adminEmail,
    action,
    targetType,
    targetId,
    changes = {},
    metadata = {},
    status = 'success',
    errorMessage = null
  }) {
    try {
      const auditLog = {
        // Admin information
        adminUid,
        adminEmail,
        
        // Action details
        action,
        targetType,
        targetId,
        
        // Changes made
        changes,
        
        // Result
        status,
        errorMessage,
        
        // Context
        // Spread first so missing values (undefined, which Firestore rejects)
        // fall back to the defaults instead of overwriting them
        metadata: {
          ...metadata,
          timestamp: admin.firestore.FieldValue.serverTimestamp(),
          userAgent: metadata.userAgent || 'Unknown',
          ipAddress: metadata.ipAddress || 'Unknown',
          requestId: metadata.requestId || null
        }
      };

      const docRef = await this.auditCollection.add(auditLog);
      return docRef.id;
    } catch (error) {
      console.error('Failed to log admin action:', error);
      // Don't throw - audit logging failure shouldn't break operations
      return null;
    }
  }

  /**
   * Log user role change
   * @param {Object} params - Role change parameters
   */
  async logRoleChange({ adminUid, adminEmail, targetUid, targetEmail, oldRole, newRole, metadata = {} }) {
    return this.logAction({
      adminUid,
      adminEmail,
      action: 'user.role.update',
      targetType: 'user',
      targetId: targetUid,
      changes: {
        field: 'role',
        oldValue: oldRole,
        newValue: newRole,
        targetEmail
      },
      metadata,
      status: 'success'
    });
  }

  /**
   * Log user status change (enable/disable)
   * @param {Object} params - Status change parameters
   */
  async logStatusChange({ adminUid, adminEmail, targetUid, targetEmail, disabled, metadata = {} }) {
    return this.logAction({
      adminUid,
      adminEmail,
      action: 'user.status.update',
      targetType: 'user',
      targetId: targetUid,
      changes: {
        field: 'disabled',
        newValue: disabled,
        targetEmail
      },
      metadata,
      status: 'success'
    });
  }

  /**
   * Log user deletion
   * @param {Object} params - Deletion parameters
   */
  async logUserDeletion({ adminUid, adminEmail, targetUid, targetEmail, metadata = {} }) {
    return this.logAction({
      adminUid,
      adminEmail,
      action: 'user.delete',
      targetType: 'user',
      targetId: targetUid,
      changes: {
        targetEmail,
        deletionType: 'soft_delete'
      },
      metadata,
      status: 'success'
    });
  }

  /**
   * Log news source changes
   * @param {Object} params - News source change parameters
   */
  async logNewsSourceChange({ adminUid, adminEmail, sourceId, action, changes, metadata = {} }) {
    return this.logAction({
      adminUid,
      adminEmail,
      action: `newsSource.${action}`,
      targetType: 'newsSource',
      targetId: sourceId,
      changes,
      metadata,
      status: 'success'
    });
  }

  /**
   * Get audit logs with filtering
   * @param {Object} options - Query options
   * @param {string} [options.adminUid] - Filter by admin UID
   * @param {string} [options.action] - Filter by action type
   * @param {string} [options.targetType] - Filter by target type
   * @param {string} [options.targetId] - Filter by target ID
   * @param {Date} [options.startDate] - Filter by start date
   * @param {Date} [options.endDate] - Filter by end date
   * @param {number} [options.limit=50] - Maximum results
   * @param {number} [options.offset=0] - Pagination offset
   * @returns {Promise<Object>} - Paginated audit logs
   */
  async getAuditLogs(options = {}) {
    try {
      const {
        adminUid,
        action,
        targetType,
        targetId,
        startDate,
        endDate,
        limit = 50,
        offset = 0
      } = options;

      let query = this.auditCollection;

      // Apply filters
      if (adminUid) {
        query = query.where('adminUid', '==', adminUid);
      }

      if (action) {
        query = query.where('action', '==', action);
      }

      if (targetType) {
        query = query.where('targetType', '==', targetType);
      }

      if (targetId) {
        query = query.where('targetId', '==', targetId);
      }

      if (startDate) {
        query = query.where('metadata.timestamp', '>=', startDate);
      }

      if (endDate) {
        query = query.where('metadata.timestamp', '<=', endDate);
      }

      // Order by timestamp descending (most recent first)
      query = query.orderBy('metadata.timestamp', 'desc');

      // Get total count for pagination (before applying limit/offset)
      const countSnapshot = await query.count().get();
      const total = countSnapshot.data().count;

      // Apply pagination
      query = query.limit(limit).offset(offset);

      const snapshot = await query.get();

      const logs = [];
      snapshot.forEach(doc => {
        logs.push({
          id: doc.id,
          ...doc.data()
        });
      });

      return {
        logs,
        pagination: {
          total,
          limit,
          offset,
          hasMore: offset + limit < total
        }
      };
    } catch (error) {
      console.error('Failed to get audit logs:', error);
      throw new Error('Failed to retrieve audit logs');
    }
  }

  /**
   * Get audit log statistics
   * @param {Date} [startDate] - Start date for stats
   * @param {Date} [endDate] - End date for stats
   * @returns {Promise<Object>} - Audit statistics
   */
  async getAuditStatistics(startDate = null, endDate = null) {
    try {
      let query = this.auditCollection;

      if (startDate) {
        query = query.where('metadata.timestamp', '>=', startDate);
      }

      if (endDate) {
        query = query.where('metadata.timestamp', '<=', endDate);
      }

      const snapshot = await query.get();

      const stats = {
        totalActions: snapshot.size,
        actionsByType: {},
        actionsByAdmin: {},
        actionsByTarget: {},
        successRate: 0,
        recentActions: []
      };

      let successCount = 0;

      snapshot.forEach(doc => {
        const data = doc.data();

        // Count by action type
        stats.actionsByType[data.action] = (stats.actionsByType[data.action] || 0) + 1;

        // Count by admin
        const adminKey = `${data.adminEmail} (${data.adminUid})`;
        stats.actionsByAdmin[adminKey] = (stats.actionsByAdmin[adminKey] || 0) + 1;

        // Count by target type
        stats.actionsByTarget[data.targetType] = (stats.actionsByTarget[data.targetType] || 0) + 1;

        // Count successes
        if (data.status === 'success') {
          successCount++;
        }
      });

      // Calculate success rate
      if (stats.totalActions > 0) {
        stats.successRate = ((successCount / stats.totalActions) * 100).toFixed(2);
      }

      // Get 10 most recent actions
      const recentQuery = query.orderBy('metadata.timestamp', 'desc').limit(10);
      const recentSnapshot = await recentQuery.get();
      
      recentSnapshot.forEach(doc => {
        stats.recentActions.push({
          id: doc.id,
          ...doc.data()
        });
      });

      return stats;
    } catch (error) {
      console.error('Failed to get audit statistics:', error);
      throw new Error('Failed to retrieve audit statistics');
    }
  }

  /**
   * Get recent actions by a specific admin
   * @param {string} adminUid - Admin UID
   * @param {number} limit - Maximum results
   * @returns {Promise<Array>} - Recent actions
   */
  async getAdminRecentActions(adminUid, limit = 20) {
    try {
      const snapshot = await this.auditCollection
        .where('adminUid', '==', adminUid)
        .orderBy('metadata.timestamp', 'desc')
        .limit(limit)
        .get();

      const actions = [];
      snapshot.forEach(doc => {
        actions.push({
          id: doc.id,
          ...doc.data()
        });
      });

      return actions;
    } catch (error) {
      console.error('Failed to get admin recent actions:', error);
      throw new Error('Failed to retrieve admin recent actions');
    }
  }

  /**
   * Get all actions on a specific target
   * @param {string} targetType - Target type (e.g., 'user')
   * @param {string} targetId - Target ID
   * @param {number} limit - Maximum results
   * @returns {Promise<Array>} - Actions on target
   */
  async getTargetHistory(targetType, targetId, limit = 50) {
    try {
      const snapshot = await this.auditCollection
        .where('targetType', '==', targetType)
        .where('targetId', '==', targetId)
        .orderBy('metadata.timestamp', 'desc')
        .limit(limit)
        .get();

      const actions = [];
      snapshot.forEach(doc => {
        actions.push({
          id: doc.id,
          ...doc.data()
        });
      });

      return actions;
    } catch (error) {
      console.error('Failed to get target history:', error);
      throw new Error('Failed to retrieve target history');
    }
  }
}

module.exports = new AdminAuditService();
