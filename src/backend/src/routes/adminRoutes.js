const express = require('express');
const router = express.Router();
const NewsSourceService = require('../services/newsSourceService');
const CategorySyncService = require('../services/categorySyncService');
const UserManagementService = require('../services/userManagementService');
const roleManagementService = require('../services/roleManagementService');
const adminAuditService = require('../services/adminAuditService');
const { verifyAdmin } = require('../middleware/adminAuth');

// Create service instances
const newsSourceService = new NewsSourceService();
const categorySyncService = new CategorySyncService();
const userManagementService = new UserManagementService();

// Apply admin authentication to all routes in this router
router.use(verifyAdmin);

/**
 * Run a full category sync and flatten the service's result
 * ({ sync: { added, removed }, currentState }) for logging and responses.
 */
async function runCategorySync(notifyUsers) {
  const result = await categorySyncService.performFullSync(notifyUsers);
  return {
    added: result.sync?.added || [],
    removed: result.sync?.removed || [],
    current: result.currentState?.categories || [],
    total: result.currentState?.totalCategories || 0
  };
}

/**
 * GET /api/admin/sources
 * Get all news sources with optional filtering
 * 
 * Query params:
 * - enabledOnly: boolean (default: false)
 * - category: string (filter by category)
 * - source: string (filter by provider)
 */
router.get('/sources', async (req, res) => {
  try {
    const { enabledOnly, category, source } = req.query;
    
    const options = {
      enabledOnly: enabledOnly === 'true',
      category: category || undefined,
      source: source || undefined
    };

    const sources = await newsSourceService.getAllSources(options);

    res.json({
      success: true,
      data: sources,
      count: sources.length
    });
  } catch (error) {
    console.error('Error fetching news sources:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch news sources',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/sources/statistics
 * Get statistics about news sources
 */
router.get('/sources/statistics', async (req, res) => {
  try {
    const stats = await newsSourceService.getStatistics();

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/sources/categories
 * Get all unique categories from sources
 * 
 * Query params:
 * - enabledOnly: boolean (default: true)
 */
router.get('/sources/categories', async (req, res) => {
  try {
    const enabledOnly = req.query.enabledOnly !== 'false';
    const categories = await newsSourceService.getCategories(enabledOnly);

    res.json({
      success: true,
      data: categories,
      count: categories.length
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/sources/:id
 * Get a specific news source by ID
 */
router.get('/sources/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const source = await newsSourceService.getSourceById(id);

    if (!source) {
      return res.status(404).json({
        success: false,
        message: 'News source not found'
      });
    }

    res.json({
      success: true,
      data: source
    });
  } catch (error) {
    console.error(`Error fetching source ${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch news source',
      error: error.message
    });
  }
});

/**
 * POST /api/admin/sources
 * Create a new news source
 * 
 * Body:
 * - name: string (required)
 * - url: string (required)
 * - category: string (required)
 * - source: string (required) - provider name
 * - enabled: boolean (optional, default: true)
 */
router.post('/sources', async (req, res) => {
  try {
    const { name, url, category, source, enabled } = req.body;

    // Validate required fields
    if (!name || !url || !category || !source) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: name, url, category, and source are required'
      });
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      return res.status(400).json({
        success: false,
        message: 'Invalid URL format'
      });
    }

    const newSource = await newsSourceService.addSource({
      name,
      url,
      category,
      source,
      enabled
    });

    console.log(`✅ Admin ${req.user.uid} created news source: ${newSource.id}`);

    // Trigger category synchronization after adding new source
    try {
      const syncResult = await runCategorySync(true);
      console.log(`📊 Category sync completed: ${syncResult.added.length} added, ${syncResult.removed.length} removed`);
    } catch (syncError) {
      console.error('⚠️ Category sync failed after source creation:', syncError);
      // Don't fail the request if sync fails - it can be retried manually
    }

    res.status(201).json({
      success: true,
      message: 'News source created successfully',
      data: newSource
    });
  } catch (error) {
    console.error('Error creating news source:', error);
    
    if (error.message.includes('already exists')) {
      return res.status(409).json({
        success: false,
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to create news source',
      error: error.message
    });
  }
});

/**
 * PUT /api/admin/sources/:id
 * Update an existing news source
 * 
 * Body: (all optional)
 * - name: string
 * - url: string
 * - category: string
 * - source: string
 * - enabled: boolean
 */
router.put('/sources/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Validate URL if provided
    if (updates.url) {
      try {
        new URL(updates.url);
      } catch {
        return res.status(400).json({
          success: false,
          message: 'Invalid URL format'
        });
      }
    }

    // Check if source exists
    const existingSource = await newsSourceService.getSourceById(id);
    if (!existingSource) {
      return res.status(404).json({
        success: false,
        message: 'News source not found'
      });
    }

    const updatedSource = await newsSourceService.updateSource(id, updates);

    console.log(`✅ Admin ${req.user.uid} updated news source: ${id}`);

    // Trigger category sync if category was changed
    if (updates.category && updates.category !== existingSource.category) {
      try {
        const syncResult = await runCategorySync(true);
        console.log(`📊 Category sync after update: ${syncResult.added.length} added, ${syncResult.removed.length} removed`);
      } catch (syncError) {
        console.error('⚠️ Category sync failed after source update:', syncError);
      }
    }

    res.json({
      success: true,
      message: 'News source updated successfully',
      data: updatedSource
    });
  } catch (error) {
    console.error(`Error updating source ${req.params.id}:`, error);
    
    if (error.message.includes('already exists')) {
      return res.status(409).json({
        success: false,
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to update news source',
      error: error.message
    });
  }
});

/**
 * DELETE /api/admin/sources/:id
 * Delete a news source
 */
router.delete('/sources/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if source exists
    const existingSource = await newsSourceService.getSourceById(id);
    if (!existingSource) {
      return res.status(404).json({
        success: false,
        message: 'News source not found'
      });
    }

    await newsSourceService.deleteSource(id);

    console.log(`✅ Admin ${req.user.uid} deleted news source: ${id}`);

    // Trigger category sync after deletion to check if category should be removed
    try {
      const syncResult = await runCategorySync(true);
      console.log(`📊 Category sync after deletion: ${syncResult.removed.length} removed`);
    } catch (syncError) {
      console.error('⚠️ Category sync failed after source deletion:', syncError);
    }

    res.json({
      success: true,
      message: 'News source deleted successfully'
    });
  } catch (error) {
    console.error(`Error deleting source ${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete news source',
      error: error.message
    });
  }
});

/**
 * PATCH /api/admin/sources/:id/toggle
 * Toggle enabled status of a news source
 */
router.patch('/sources/:id/toggle', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if source exists
    const existingSource = await newsSourceService.getSourceById(id);
    if (!existingSource) {
      return res.status(404).json({
        success: false,
        message: 'News source not found'
      });
    }

    const updatedSource = await newsSourceService.toggleSource(id);

    console.log(`✅ Admin ${req.user.uid} toggled news source ${id}: ${updatedSource.enabled}`);

    res.json({
      success: true,
      message: `News source ${updatedSource.enabled ? 'enabled' : 'disabled'} successfully`,
      data: updatedSource
    });
  } catch (error) {
    console.error(`Error toggling source ${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle news source',
      error: error.message
    });
  }
});

/**
 * POST /api/admin/sources/seed
 * Seed news sources from migration script
 * WARNING: Use with caution - can add many sources
 * 
 * Body:
 * - clearExisting: boolean (default: false) - whether to clear existing sources first
 */
router.post('/sources/seed', async (req, res) => {
  try {
    const { clearExisting = false } = req.body;

    // Import migration functions
    const { parseHindustanTimes, parseNewRSSSources } = require('../scripts/migrateRSSFeeds');

    // Parse all sources
    const hindustanSources = parseHindustanTimes();
    const newSources = parseNewRSSSources();
    const allSources = [...hindustanSources, ...newSources];

    // Seed to Firestore
    const result = await newsSourceService.seedSources(allSources, clearExisting);

    console.log(`✅ Admin ${req.user.uid} seeded ${result.added} news sources`);

    // Trigger full category sync after seeding (important for bulk operations)
    try {
      const syncResult = await runCategorySync(true);
      console.log(`📊 Category sync after seed: ${syncResult.added.length} added, ${syncResult.removed.length} removed, ${syncResult.total} total`);
    } catch (syncError) {
      console.error('⚠️ Category sync failed after seeding:', syncError);
    }

    res.json({
      success: true,
      message: 'News sources seeded successfully',
      data: result
    });
  } catch (error) {
    console.error('Error seeding sources:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to seed news sources',
      error: error.message
    });
  }
});

/**
 * PATCH /api/admin/sources/:id/enable
 * Enable a news source
 */
router.patch('/sources/:id/enable', async (req, res) => {
  try {
    const { id } = req.params;

    const updatedSource = await newsSourceService.enableSource(id);

    console.log(`✅ Admin ${req.user.uid} enabled news source: ${id}`);

    res.json({
      success: true,
      message: 'News source enabled successfully',
      data: updatedSource
    });
  } catch (error) {
    console.error(`Error enabling source ${req.params.id}:`, error);
    
    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'News source not found'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to enable news source',
      error: error.message
    });
  }
});

/**
 * PATCH /api/admin/sources/:id/disable
 * Disable a news source
 */
router.patch('/sources/:id/disable', async (req, res) => {
  try {
    const { id } = req.params;

    const updatedSource = await newsSourceService.disableSource(id);

    console.log(`✅ Admin ${req.user.uid} disabled news source: ${id}`);

    res.json({
      success: true,
      message: 'News source disabled successfully',
      data: updatedSource
    });
  } catch (error) {
    console.error(`Error disabling source ${req.params.id}:`, error);
    
    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        message: 'News source not found'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to disable news source',
      error: error.message
    });
  }
});

/**
 * POST /api/admin/sync/categories
 * Manually trigger category synchronization
 * Useful for maintenance, troubleshooting, or forcing sync without source changes
 * 
 * Body:
 * - notifyUsers: boolean (default: true) - whether to notify users about new categories
 */
router.post('/sync/categories', async (req, res) => {
  try {
    const { notifyUsers = true } = req.body;

    const syncResult = await runCategorySync(notifyUsers);

    console.log(`✅ Admin ${req.user.uid} triggered manual category sync`);
    console.log(`📊 Sync results: ${syncResult.added.length} added, ${syncResult.removed.length} removed, ${syncResult.total} total`);

    res.json({
      success: true,
      message: 'Category synchronization completed',
      data: {
        categoriesAdded: syncResult.added,
        categoriesRemoved: syncResult.removed,
        currentCategories: syncResult.current,
        totalCategories: syncResult.total,
        notifiedUsers: notifyUsers
      }
    });
  } catch (error) {
    console.error('Error during manual category sync:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to synchronize categories',
      error: error.message
    });
  }
});

// ============================================================================
// USER MANAGEMENT ROUTES
// ============================================================================

/**
 * GET /api/admin/users
 * Get all registered users with pagination and filtering
 * 
 * Query params:
 * - limit: number (default: 100)
 * - offset: number (default: 0)
 * - role: string (filter by role: 'admin', 'user')
 * - emailVerified: boolean (filter by email verification)
 * - disabled: boolean (filter by disabled status)
 */
router.get('/users', async (req, res) => {
  try {
    const {
      limit = 1000,
      offset = 0,
      role,
      emailVerified,
      disabled
    } = req.query;

    const options = {
      limit: parseInt(limit),
      offset: parseInt(offset),
      role: role || undefined,
      emailVerified: emailVerified !== undefined ? emailVerified === 'true' : undefined,
      disabled: disabled !== undefined ? disabled === 'true' : undefined
    };

    const result = await userManagementService.getAllUsers(options);

    // Return in consistent format
    res.json({
      success: true,
      data: result.users || [],
      pagination: result.pagination,
      count: result.users?.length || 0
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/users/statistics
 * Get user statistics for dashboard
 */
router.get('/users/statistics', async (req, res) => {
  try {
    const result = await userManagementService.getUserStatistics();
    res.json(result);
  } catch (error) {
    console.error('Error fetching user statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user statistics',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/users/search
 * Search users by email or name
 * 
 * Query params:
 * - q: string (search term)
 * - limit: number (default: 20)
 */
router.get('/users/search', async (req, res) => {
  try {
    const { q: searchTerm, limit = 20 } = req.query;

    if (!searchTerm) {
      return res.status(400).json({
        success: false,
        message: 'Search term (q) is required'
      });
    }

    const result = await userManagementService.searchUsers(searchTerm, parseInt(limit));
    res.json(result);
  } catch (error) {
    console.error('Error searching users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search users',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/users/:uid
 * Get detailed information about a specific user
 */
router.get('/users/:uid', async (req, res) => {
  try {
    const { uid } = req.params;

    if (!uid) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    const result = await userManagementService.getUserById(uid);
    res.json(result);
  } catch (error) {
    console.error('Error fetching user:', error);
    const statusCode = error.message.includes('not found') ? 404 : 500;
    res.status(statusCode).json({
      success: false,
      message: 'Failed to fetch user',
      error: error.message
    });
  }
});

/**
 * PATCH /api/admin/users/:uid/status
 * Update user status (enable/disable account)
 * 
 * Body:
 * - disabled: boolean
 */
router.patch('/users/:uid/status', async (req, res) => {
  try {
    const { uid } = req.params;
    const { disabled } = req.body;

    if (!uid) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    if (typeof disabled !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'disabled field must be a boolean'
      });
    }

    // Prevent admin from disabling themselves
    if (uid === req.user.uid && disabled) {
      return res.status(400).json({
        success: false,
        message: 'You cannot disable your own account'
      });
    }

    const result = await userManagementService.updateUserStatus(uid, disabled);
    
    // Log admin action
    await adminAuditService.logStatusChange({
      adminUid: req.user.uid,
      adminEmail: req.user.email,
      targetUid: uid,
      targetEmail: result.user.email,
      disabled,
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      }
    });

    res.json(result);
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user status',
      error: error.message
    });
  }
});

/**
 * DELETE /api/admin/users/:uid
 * Mark user for deletion (soft delete)
 */
router.delete('/users/:uid', async (req, res) => {
  try {
    const { uid } = req.params;

    if (!uid) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    // Prevent admin from deleting themselves
    if (uid === req.user.uid) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account'
      });
    }

    const result = await userManagementService.deleteUser(uid);
    
    // Log admin action
    await adminAuditService.logUserDeletion({
      adminUid: req.user.uid,
      adminEmail: req.user.email,
      targetUid: uid,
      targetEmail: result.user.email,
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      }
    });

    res.json(result);
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user',
      error: error.message
    });
  }
});

// =====================================================
// ROLE MANAGEMENT ENDPOINTS
// =====================================================

/**
 * POST /api/admin/users/:uid/promote
 * Promote a user to admin role
 */
router.post('/users/:uid/promote', async (req, res) => {
  try {
    const { uid } = req.params;

    if (!uid) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    // Prevent self-promotion
    if (uid === req.user.uid) {
      return res.status(400).json({
        success: false,
        message: 'You cannot promote yourself to admin'
      });
    }

    const result = await roleManagementService.promoteToAdmin(uid, req.user.uid);

    // Log admin action
    await adminAuditService.logRoleChange({
      adminUid: req.user.uid,
      adminEmail: req.user.email,
      targetUid: uid,
      targetEmail: result.email,
      oldRole: 'user',
      newRole: 'admin',
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      }
    });

    res.json({
      success: true,
      message: 'User promoted to admin successfully',
      data: result
    });
  } catch (error) {
    console.error('Error promoting user to admin:', error);
    
    // Log failed action
    await adminAuditService.logAction({
      adminUid: req.user.uid,
      adminEmail: req.user.email,
      action: 'user.role.promote',
      targetType: 'user',
      targetId: req.params.uid,
      changes: { attempted: 'promote to admin' },
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      },
      status: 'failure',
      errorMessage: error.message
    });

    res.status(400).json({
      success: false,
      message: error.message || 'Failed to promote user to admin'
    });
  }
});

/**
 * POST /api/admin/users/:uid/demote
 * Demote an admin to regular user
 */
router.post('/users/:uid/demote', async (req, res) => {
  try {
    const { uid } = req.params;

    if (!uid) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    // Prevent self-demotion
    if (uid === req.user.uid) {
      return res.status(400).json({
        success: false,
        message: 'You cannot demote yourself from admin'
      });
    }

    const result = await roleManagementService.demoteFromAdmin(uid, req.user.uid);

    // Log admin action
    await adminAuditService.logRoleChange({
      adminUid: req.user.uid,
      adminEmail: req.user.email,
      targetUid: uid,
      targetEmail: result.email,
      oldRole: 'admin',
      newRole: 'user',
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      }
    });

    res.json({
      success: true,
      message: 'Admin demoted to user successfully',
      data: result
    });
  } catch (error) {
    console.error('Error demoting admin to user:', error);
    
    // Log failed action
    await adminAuditService.logAction({
      adminUid: req.user.uid,
      adminEmail: req.user.email,
      action: 'user.role.demote',
      targetType: 'user',
      targetId: req.params.uid,
      changes: { attempted: 'demote from admin' },
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      },
      status: 'failure',
      errorMessage: error.message
    });

    res.status(400).json({
      success: false,
      message: error.message || 'Failed to demote admin to user'
    });
  }
});

/**
 * GET /api/admin/roles/admins
 * Get list of all admins
 */
router.get('/roles/admins', async (req, res) => {
  try {
    const admins = await roleManagementService.getAllAdmins();

    res.json({
      success: true,
      data: admins,
      count: admins.length
    });
  } catch (error) {
    console.error('Error fetching admins:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch admin list',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/users/:uid/role
 * Get user's role information
 */
router.get('/users/:uid/role', async (req, res) => {
  try {
    const { uid } = req.params;

    if (!uid) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    const roleInfo = await roleManagementService.getUserRole(uid);

    res.json({
      success: true,
      data: roleInfo
    });
  } catch (error) {
    console.error('Error fetching user role:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user role',
      error: error.message
    });
  }
});

// =====================================================
// AUDIT LOG ENDPOINTS
// =====================================================

/**
 * GET /api/admin/audit/logs
 * Get audit logs with filtering
 */
router.get('/audit/logs', async (req, res) => {
  try {
    const {
      adminUid,
      action,
      targetType,
      targetId,
      startDate,
      endDate,
      limit,
      offset
    } = req.query;

    const options = {
      adminUid,
      action,
      targetType,
      targetId,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      offset: offset ? parseInt(offset) : undefined
    };

    const result = await adminAuditService.getAuditLogs(options);

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch audit logs',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/audit/statistics
 * Get audit log statistics
 */
router.get('/audit/statistics', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const stats = await adminAuditService.getAuditStatistics(
      startDate ? new Date(startDate) : null,
      endDate ? new Date(endDate) : null
    );

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error fetching audit statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch audit statistics',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/audit/my-actions
 * Get current admin's recent actions
 */
router.get('/audit/my-actions', async (req, res) => {
  try {
    const { limit } = req.query;
    const actions = await adminAuditService.getAdminRecentActions(
      req.user.uid,
      limit ? parseInt(limit) : 20
    );

    res.json({
      success: true,
      data: actions,
      count: actions.length
    });
  } catch (error) {
    console.error('Error fetching admin actions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch admin actions',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/audit/target/:targetType/:targetId
 * Get all actions on a specific target
 */
router.get('/audit/target/:targetType/:targetId', async (req, res) => {
  try {
    const { targetType, targetId } = req.params;
    const { limit } = req.query;

    if (!targetType || !targetId) {
      return res.status(400).json({
        success: false,
        message: 'Target type and ID are required'
      });
    }

    const actions = await adminAuditService.getTargetHistory(
      targetType,
      targetId,
      limit ? parseInt(limit) : 50
    );

    res.json({
      success: true,
      data: actions,
      count: actions.length
    });
  } catch (error) {
    console.error('Error fetching target history:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch target history',
      error: error.message
    });
  }
});

module.exports = router;
