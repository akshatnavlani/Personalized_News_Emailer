import { describe, it, expect, vi, beforeEach } from 'vitest';
import { adminUserAPI, adminRoleAPI, adminAuditAPI } from '../../../../src/frontend/src/services/adminAPI';

global.fetch = vi.fn();

const mockGetAdminToken = vi.fn().mockResolvedValue('mock-token');

describe('adminUserAPI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetch.mockClear();
  });

  describe('getAllUsers', () => {
    it('should fetch users with default parameters', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { users: [] } })
      });

      await adminUserAPI.getAllUsers(mockGetAdminToken);

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/admin/users?limit=50&offset=0'),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer mock-token'
          })
        })
      );
    });

    it('should fetch users with custom parameters', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { users: [] } })
      });

      await adminUserAPI.getAllUsers(mockGetAdminToken, {
        limit: 100,
        offset: 50,
        role: 'admin',
        emailVerified: true,
        disabled: false
      });

      const call = fetch.mock.calls[0][0];
      expect(call).toContain('limit=100');
      expect(call).toContain('offset=50');
      expect(call).toContain('role=admin');
      expect(call).toContain('emailVerified=true');
      expect(call).toContain('disabled=false');
    });
  });

  describe('getUserStatistics', () => {
    it('should fetch user statistics', async () => {
      const mockStats = { totalUsers: 100, adminUsers: 5 };
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: mockStats })
      });

      const result = await adminUserAPI.getUserStatistics(mockGetAdminToken);

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/admin/users/statistics'),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer mock-token'
          })
        })
      );
      expect(result).toEqual({ success: true, data: mockStats });
    });
  });

  describe('searchUsers', () => {
    it('should search users with search term', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { users: [] } })
      });

      await adminUserAPI.searchUsers(mockGetAdminToken, 'test@example.com');

      const call = fetch.mock.calls[0][0];
      expect(call).toContain('/api/admin/users/search');
      expect(call).toContain('q=test%40example.com'); // URL encoded
      expect(call).toContain('limit=20');
    });

    it('should search users with custom limit', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { users: [] } })
      });

      await adminUserAPI.searchUsers(mockGetAdminToken, 'test', 50);

      const call = fetch.mock.calls[0][0];
      expect(call).toContain('limit=50');
    });
  });

  describe('getUserById', () => {
    it('should fetch user by ID', async () => {
      const mockUser = { uid: 'user123', email: 'test@example.com' };
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: mockUser })
      });

      const result = await adminUserAPI.getUserById(mockGetAdminToken, 'user123');

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/admin/users/user123'),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer mock-token'
          })
        })
      );
      expect(result).toEqual({ success: true, data: mockUser });
    });
  });

  describe('updateUserStatus', () => {
    it('should update user status', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true })
      });

      await adminUserAPI.updateUserStatus(mockGetAdminToken, 'user123', true);

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/admin/users/user123/status'),
        expect.objectContaining({
          method: 'PATCH',
          headers: expect.objectContaining({
            'Authorization': 'Bearer mock-token'
          }),
          body: JSON.stringify({ disabled: true })
        })
      );
    });
  });

  describe('deleteUser', () => {
    it('should delete user', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true })
      });

      await adminUserAPI.deleteUser(mockGetAdminToken, 'user123');

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/admin/users/user123'),
        expect.objectContaining({
          method: 'DELETE',
          headers: expect.objectContaining({
            'Authorization': 'Bearer mock-token'
          })
        })
      );
    });
  });

  describe('Error Handling', () => {
    it('should throw error when response is not ok', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({ message: 'Unauthorized' })
      });

      await expect(
        adminUserAPI.getAllUsers(mockGetAdminToken)
      ).rejects.toThrow('Unauthorized');
    });

    it('should throw generic error when no message provided', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({})
      });

      await expect(
        adminUserAPI.getAllUsers(mockGetAdminToken)
      ).rejects.toThrow('API request failed');
    });
  });
});

describe('adminRoleAPI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetch.mockClear();
  });

  describe('promoteToAdmin', () => {
    it('should promote user to admin', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true })
      });

      await adminRoleAPI.promoteToAdmin(mockGetAdminToken, 'user123');

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/admin/users/user123/promote'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Authorization': 'Bearer mock-token'
          })
        })
      );
    });
  });

  describe('demoteFromAdmin', () => {
    it('should demote admin to user', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true })
      });

      await adminRoleAPI.demoteFromAdmin(mockGetAdminToken, 'user123');

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/admin/users/user123/demote'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Authorization': 'Bearer mock-token'
          })
        })
      );
    });
  });

  describe('getAllAdmins', () => {
    it('should fetch all admins', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { admins: [] } })
      });

      await adminRoleAPI.getAllAdmins(mockGetAdminToken);

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/admin/roles/admins'),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer mock-token'
          })
        })
      );
    });
  });

  describe('getUserRole', () => {
    it('should fetch user role', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { role: 'admin' } })
      });

      await adminRoleAPI.getUserRole(mockGetAdminToken, 'user123');

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/admin/users/user123/role'),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': 'Bearer mock-token'
          })
        })
      );
    });
  });
});

describe('adminAuditAPI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetch.mockClear();
  });

  describe('getAuditLogs', () => {
    it('should fetch audit logs with default parameters', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { logs: [] } })
      });

      await adminAuditAPI.getAuditLogs(mockGetAdminToken);

      const call = fetch.mock.calls[0][0];
      expect(call).toContain('/api/admin/audit/logs');
      expect(call).toContain('limit=50');
      expect(call).toContain('offset=0');
    });

    it('should fetch audit logs with filters', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { logs: [] } })
      });

      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      await adminAuditAPI.getAuditLogs(mockGetAdminToken, {
        adminUid: 'admin123',
        action: 'USER_STATUS_CHANGED',
        targetType: 'user',
        targetId: 'user123',
        startDate,
        endDate,
        limit: 100,
        offset: 20
      });

      const call = fetch.mock.calls[0][0];
      expect(call).toContain('adminUid=admin123');
      expect(call).toContain('action=USER_STATUS_CHANGED');
      expect(call).toContain('targetType=user');
      expect(call).toContain('targetId=user123');
      expect(call).toContain('limit=100');
      expect(call).toContain('offset=20');
    });
  });

  describe('getAuditStatistics', () => {
    it('should fetch audit statistics without dates', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { totalActions: 100 } })
      });

      await adminAuditAPI.getAuditStatistics(mockGetAdminToken);

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/admin/audit/statistics'),
        expect.any(Object)
      );
    });

    it('should fetch audit statistics with date range', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { totalActions: 50 } })
      });

      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      await adminAuditAPI.getAuditStatistics(mockGetAdminToken, startDate, endDate);

      const call = fetch.mock.calls[0][0];
      expect(call).toContain('startDate=');
      expect(call).toContain('endDate=');
    });
  });

  describe('getMyActions', () => {
    it('should fetch current admin actions with default limit', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { actions: [] } })
      });

      await adminAuditAPI.getMyActions(mockGetAdminToken);

      const call = fetch.mock.calls[0][0];
      expect(call).toContain('/api/admin/audit/my-actions');
      expect(call).toContain('limit=20');
    });

    it('should fetch current admin actions with custom limit', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { actions: [] } })
      });

      await adminAuditAPI.getMyActions(mockGetAdminToken, 50);

      const call = fetch.mock.calls[0][0];
      expect(call).toContain('limit=50');
    });
  });

  describe('getTargetHistory', () => {
    it('should fetch target history', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { history: [] } })
      });

      await adminAuditAPI.getTargetHistory(mockGetAdminToken, 'user', 'user123');

      const call = fetch.mock.calls[0][0];
      expect(call).toContain('/api/admin/audit/target/user/user123');
      expect(call).toContain('limit=50');
    });

    it('should fetch target history with custom limit', async () => {
      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: { history: [] } })
      });

      await adminAuditAPI.getTargetHistory(mockGetAdminToken, 'user', 'user123', 100);

      const call = fetch.mock.calls[0][0];
      expect(call).toContain('limit=100');
    });
  });
});
