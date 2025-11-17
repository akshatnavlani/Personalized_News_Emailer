/**
 * Admin API Service
 * 
 * Handles all API calls to admin endpoints with authentication
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/**
 * Get admin token from auth context
 * Must be called within component that has access to useAdminAuth
 */
const getAuthHeaders = async (getAdminToken) => {
  const token = await getAdminToken();
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
};

/**
 * Handle API response
 */
const handleResponse = async (response) => {
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.message || 'API request failed');
  }
  
  return data;
};

/**
 * User Management API
 */
export const adminUserAPI = {
  /**
   * Get all users with pagination and filtering
   */
  getAllUsers: async (getAdminToken, options = {}) => {
    const { limit = 50, offset = 0, role, emailVerified, disabled } = options;
    
    const params = new URLSearchParams({
      limit: limit.toString(),
      offset: offset.toString()
    });
    
    if (role) params.append('role', role);
    if (emailVerified !== undefined) params.append('emailVerified', emailVerified.toString());
    if (disabled !== undefined) params.append('disabled', disabled.toString());
    
    const headers = await getAuthHeaders(getAdminToken);
    const response = await fetch(
      `${API_BASE_URL}/api/admin/users?${params}`,
      { headers }
    );
    
    return handleResponse(response);
  },

  /**
   * Get user statistics for dashboard
   */
  getUserStatistics: async (getAdminToken) => {
    const headers = await getAuthHeaders(getAdminToken);
    const response = await fetch(
      `${API_BASE_URL}/api/admin/users/statistics`,
      { headers }
    );
    
    return handleResponse(response);
  },

  /**
   * Search users by email or name
   */
  searchUsers: async (getAdminToken, searchTerm, limit = 20) => {
    const params = new URLSearchParams({
      q: searchTerm,
      limit: limit.toString()
    });
    
    const headers = await getAuthHeaders(getAdminToken);
    const response = await fetch(
      `${API_BASE_URL}/api/admin/users/search?${params}`,
      { headers }
    );
    
    return handleResponse(response);
  },

  /**
   * Get user by ID
   */
  getUserById: async (getAdminToken, uid) => {
    const headers = await getAuthHeaders(getAdminToken);
    const response = await fetch(
      `${API_BASE_URL}/api/admin/users/${uid}`,
      { headers }
    );
    
    return handleResponse(response);
  },

  /**
   * Update user status (enable/disable)
   */
  updateUserStatus: async (getAdminToken, uid, disabled) => {
    const headers = await getAuthHeaders(getAdminToken);
    const response = await fetch(
      `${API_BASE_URL}/api/admin/users/${uid}/status`,
      {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ disabled })
      }
    );
    
    return handleResponse(response);
  },

  /**
   * Delete user (soft delete)
   */
  deleteUser: async (getAdminToken, uid) => {
    const headers = await getAuthHeaders(getAdminToken);
    const response = await fetch(
      `${API_BASE_URL}/api/admin/users/${uid}`,
      {
        method: 'DELETE',
        headers
      }
    );
    
    return handleResponse(response);
  }
};

/**
 * Role Management API
 */
export const adminRoleAPI = {
  /**
   * Promote user to admin
   */
  promoteToAdmin: async (getAdminToken, uid) => {
    const headers = await getAuthHeaders(getAdminToken);
    const response = await fetch(
      `${API_BASE_URL}/api/admin/users/${uid}/promote`,
      {
        method: 'POST',
        headers
      }
    );
    
    return handleResponse(response);
  },

  /**
   * Demote admin to user
   */
  demoteFromAdmin: async (getAdminToken, uid) => {
    const headers = await getAuthHeaders(getAdminToken);
    const response = await fetch(
      `${API_BASE_URL}/api/admin/users/${uid}/demote`,
      {
        method: 'POST',
        headers
      }
    );
    
    return handleResponse(response);
  },

  /**
   * Get all admins
   */
  getAllAdmins: async (getAdminToken) => {
    const headers = await getAuthHeaders(getAdminToken);
    const response = await fetch(
      `${API_BASE_URL}/api/admin/roles/admins`,
      { headers }
    );
    
    return handleResponse(response);
  },

  /**
   * Get user role information
   */
  getUserRole: async (getAdminToken, uid) => {
    const headers = await getAuthHeaders(getAdminToken);
    const response = await fetch(
      `${API_BASE_URL}/api/admin/users/${uid}/role`,
      { headers }
    );
    
    return handleResponse(response);
  }
};

/**
 * Audit Log API
 */
export const adminAuditAPI = {
  /**
   * Get audit logs with filtering
   */
  getAuditLogs: async (getAdminToken, options = {}) => {
    const { adminUid, action, targetType, targetId, startDate, endDate, limit = 50, offset = 0 } = options;
    
    const params = new URLSearchParams({
      limit: limit.toString(),
      offset: offset.toString()
    });
    
    if (adminUid) params.append('adminUid', adminUid);
    if (action) params.append('action', action);
    if (targetType) params.append('targetType', targetType);
    if (targetId) params.append('targetId', targetId);
    if (startDate) params.append('startDate', startDate.toISOString());
    if (endDate) params.append('endDate', endDate.toISOString());
    
    const headers = await getAuthHeaders(getAdminToken);
    const response = await fetch(
      `${API_BASE_URL}/api/admin/audit/logs?${params}`,
      { headers }
    );
    
    return handleResponse(response);
  },

  /**
   * Get audit statistics
   */
  getAuditStatistics: async (getAdminToken, startDate = null, endDate = null) => {
    const params = new URLSearchParams();
    
    if (startDate) params.append('startDate', startDate.toISOString());
    if (endDate) params.append('endDate', endDate.toISOString());
    
    const headers = await getAuthHeaders(getAdminToken);
    const response = await fetch(
      `${API_BASE_URL}/api/admin/audit/statistics?${params}`,
      { headers }
    );
    
    return handleResponse(response);
  },

  /**
   * Get current admin's recent actions
   */
  getMyActions: async (getAdminToken, limit = 20) => {
    const params = new URLSearchParams({
      limit: limit.toString()
    });
    
    const headers = await getAuthHeaders(getAdminToken);
    const response = await fetch(
      `${API_BASE_URL}/api/admin/audit/my-actions?${params}`,
      { headers }
    );
    
    return handleResponse(response);
  },

  /**
   * Get target history
   */
  getTargetHistory: async (getAdminToken, targetType, targetId, limit = 50) => {
    const params = new URLSearchParams({
      limit: limit.toString()
    });
    
    const headers = await getAuthHeaders(getAdminToken);
    const response = await fetch(
      `${API_BASE_URL}/api/admin/audit/target/${targetType}/${targetId}?${params}`,
      { headers }
    );
    
    return handleResponse(response);
  }
};

export default {
  user: adminUserAPI,
  role: adminRoleAPI,
  audit: adminAuditAPI
};
