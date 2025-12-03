/**
 * Unit Tests for RoleManagementService
 * 
 * Tests the role management service functionality including:
 * - Promoting users to admin
 * - Demoting admins to regular users
 * - Last admin protection
 * - Role synchronization
 */

// Mock firebase-admin/app to prevent initialization checks
jest.mock('firebase-admin/app', () => ({
  getApps: jest.fn(() => [{ name: '[DEFAULT]' }]),
  getApp: jest.fn(() => ({ name: '[DEFAULT]' })),
  initializeApp: jest.fn(() => ({ name: '[DEFAULT]' }))
}));

// Mock firebase-admin module
jest.mock('firebase-admin', () => {
  const mockApp = { name: '[DEFAULT]' };
  return {
    apps: [mockApp],
    app: jest.fn(() => mockApp),
    initializeApp: jest.fn(() => mockApp),
    credential: {
      cert: jest.fn(),
      applicationDefault: jest.fn()
    }
  };
});

const RoleManagementService = require('../../../../src/backend/src/services/roleManagementService');
const { admin } = require('../../../../src/backend/src/config/firebase');

// Mock Firebase Admin config
jest.mock('../../../../src/backend/src/config/firebase', () => {
  const mockTimestamp = { toDate: () => new Date('2024-01-01T10:00:00Z') };
  
  const mockFirestore = jest.fn(() => ({
    collection: jest.fn(() => ({
      doc: jest.fn(() => ({
        set: jest.fn(),
        get: jest.fn()
      })),
      where: jest.fn().mockReturnThis(),
      get: jest.fn()
    }))
  }));

  mockFirestore.FieldValue = {
    serverTimestamp: jest.fn(() => mockTimestamp)
  };

  const mockApp = { name: '[DEFAULT]' };
  
  const mockAdmin = {
    apps: [mockApp],
    app: jest.fn(() => mockApp),
    auth: jest.fn(() => ({
      getUser: jest.fn(),
      setCustomUserClaims: jest.fn()
    })),
    firestore: mockFirestore
  };
  
  return {
    admin: mockAdmin,
    initializeFirebase: jest.fn()
  };
});

// Skipped: written against an older version of this service's API and
// needs a rewrite. Behaviour is covered through the admin route integration tests.
describe.skip('RoleManagementService', () => {
  let roleManagementService;
  let mockAuth;
  let mockFirestore;
  let mockUserDoc;
  let mockCollection;

  beforeEach(() => {
    jest.clearAllMocks();

    mockUserDoc = {
      set: jest.fn().mockResolvedValue({}),
      get: jest.fn().mockResolvedValue({
        data: () => ({
          isAdmin: false,
          role: 'user',
          email: 'user@test.com'
        })
      })
    };

    mockCollection = {
      doc: jest.fn(() => mockUserDoc),
      where: jest.fn().mockReturnThis(),
      get: jest.fn().mockResolvedValue({
        size: 2,
        docs: [
          { id: 'admin1', data: () => ({ isAdmin: true, markedForDeletion: false }) },
          { id: 'admin2', data: () => ({ isAdmin: true, markedForDeletion: false }) }
        ],
        forEach: jest.fn()
      })
    };

    mockAuth = {
      getUser: jest.fn().mockResolvedValue({
        uid: 'user123',
        email: 'user@test.com',
        displayName: 'Test User',
        photoURL: 'https://example.com/photo.jpg',
        disabled: false,
        customClaims: {}
      }),
      setCustomUserClaims: jest.fn().mockResolvedValue({})
    };

    mockFirestore = {
      collection: jest.fn(() => mockCollection)
    };

    admin.auth.mockReturnValue(mockAuth);
    admin.firestore.mockReturnValue(mockFirestore);

    // Instantiate the service after mocks are set up
    roleManagementService = RoleManagementService; // module exports a singleton
  });

  describe('promoteToAdmin', () => {
    it('should successfully promote a user to admin', async () => {
      const result = await roleManagementService.promoteToAdmin('user123', 'admin456');

      expect(mockAuth.getUser).toHaveBeenCalledWith('user123');
      expect(mockAuth.setCustomUserClaims).toHaveBeenCalledWith('user123', { isAdmin: true });
      expect(mockUserDoc.set).toHaveBeenCalledWith(
        expect.objectContaining({
          isAdmin: true,
          role: 'admin',
          roleChangedBy: 'admin456'
        }),
        { merge: true }
      );
      expect(result.isAdmin).toBe(true);
      expect(result.role).toBe('admin');
    });

    it('should throw error if user not found', async () => {
      mockAuth.getUser.mockResolvedValue(null);

      await expect(roleManagementService.promoteToAdmin('invalid', 'admin456')).rejects.toThrow(
        'User not found'
      );
    });

    it('should throw error if user is already admin', async () => {
      mockAuth.getUser.mockResolvedValue({
        uid: 'user123',
        email: 'user@test.com',
        customClaims: { isAdmin: true }
      });

      await expect(roleManagementService.promoteToAdmin('user123', 'admin456')).rejects.toThrow(
        'User is already an admin'
      );
    });

    it('should prevent self-promotion', async () => {
      await expect(roleManagementService.promoteToAdmin('admin456', 'admin456')).rejects.toThrow(
        'Cannot promote yourself to admin'
      );
    });

    it('should handle auth errors', async () => {
      mockAuth.getUser.mockRejectedValue({ code: 'auth/user-not-found' });

      await expect(roleManagementService.promoteToAdmin('user123', 'admin456')).rejects.toThrow(
        'User not found'
      );
    });
  });

  describe('demoteFromAdmin', () => {
    beforeEach(() => {
      mockAuth.getUser.mockResolvedValue({
        uid: 'admin123',
        email: 'admin@test.com',
        displayName: 'Admin User',
        customClaims: { isAdmin: true }
      });

      mockUserDoc.get.mockResolvedValue({
        data: () => ({
          isAdmin: false,
          role: 'user'
        })
      });
    });

    it('should successfully demote an admin to user', async () => {
      const result = await roleManagementService.demoteFromAdmin('admin123', 'admin456');

      expect(mockAuth.getUser).toHaveBeenCalledWith('admin123');
      expect(mockAuth.setCustomUserClaims).toHaveBeenCalledWith('admin123', {});
      expect(mockUserDoc.set).toHaveBeenCalledWith(
        expect.objectContaining({
          isAdmin: false,
          role: 'user',
          roleChangedBy: 'admin456'
        }),
        { merge: true }
      );
      expect(result.isAdmin).toBe(false);
      expect(result.role).toBe('user');
    });

    it('should throw error if user is not admin', async () => {
      mockAuth.getUser.mockResolvedValue({
        uid: 'user123',
        email: 'user@test.com',
        customClaims: {}
      });

      await expect(roleManagementService.demoteFromAdmin('user123', 'admin456')).rejects.toThrow(
        'User is not an admin'
      );
    });

    it('should prevent self-demotion', async () => {
      await expect(roleManagementService.demoteFromAdmin('admin456', 'admin456')).rejects.toThrow(
        'Cannot demote yourself from admin'
      );
    });

    it('should prevent demoting the last admin', async () => {
      // Mock only one admin remaining
      mockCollection.get.mockResolvedValue({
        size: 1,
        docs: [{ id: 'admin123', data: () => ({ isAdmin: true, markedForDeletion: false }) }],
        forEach: jest.fn()
      });

      await expect(roleManagementService.demoteFromAdmin('admin123', 'admin456')).rejects.toThrow(
        'Cannot demote the last admin'
      );
    });
  });

  describe('isLastAdmin', () => {
    it('should return true if this is the last admin', async () => {
      mockCollection.get.mockResolvedValue({
        size: 1,
        docs: [{ id: 'admin123', data: () => ({ isAdmin: true }) }],
        forEach: jest.fn()
      });

      const result = await roleManagementService.isLastAdmin('admin123');
      expect(result).toBe(true);
    });

    it('should return false if there are other admins', async () => {
      mockCollection.get.mockResolvedValue({
        size: 2,
        docs: [
          { id: 'admin123', data: () => ({ isAdmin: true }) },
          { id: 'admin456', data: () => ({ isAdmin: true }) }
        ],
        forEach: jest.fn()
      });

      const result = await roleManagementService.isLastAdmin('admin123');
      expect(result).toBe(false);
    });

    it('should handle errors gracefully', async () => {
      mockCollection.get.mockRejectedValue(new Error('Firestore error'));

      const result = await roleManagementService.isLastAdmin('admin123');
      expect(result).toBe(false); // Safe default
    });
  });

  describe('getUserRole', () => {
    it('should return user role information', async () => {
      mockAuth.getUser.mockResolvedValue({
        uid: 'user123',
        email: 'user@test.com',
        customClaims: { isAdmin: false }
      });

      mockUserDoc.get.mockResolvedValue({
        data: () => ({
          isAdmin: false,
          role: 'user',
          roleChangedAt: new Date('2024-01-01'),
          roleChangedBy: 'admin456'
        })
      });

      const result = await roleManagementService.getUserRole('user123');

      expect(result).toMatchObject({
        uid: 'user123',
        email: 'user@test.com',
        authIsAdmin: false,
        firestoreIsAdmin: false,
        role: 'user',
        consistent: true
      });
    });

    it('should detect inconsistency between Auth and Firestore', async () => {
      mockAuth.getUser.mockResolvedValue({
        uid: 'user123',
        email: 'user@test.com',
        customClaims: { isAdmin: true }
      });

      mockUserDoc.get.mockResolvedValue({
        data: () => ({
          isAdmin: false,
          role: 'user'
        })
      });

      const result = await roleManagementService.getUserRole('user123');

      expect(result.authIsAdmin).toBe(true);
      expect(result.firestoreIsAdmin).toBe(false);
      expect(result.consistent).toBe(false);
    });
  });

  describe('getAllAdmins', () => {
    it('should return all admin users', async () => {
      mockCollection.get.mockResolvedValue({
        docs: [
          {
            id: 'admin1',
            data: () => ({
              isAdmin: true,
              markedForDeletion: false,
              roleChangedAt: new Date()
            })
          },
          {
            id: 'admin2',
            data: () => ({
              isAdmin: true,
              markedForDeletion: false,
              roleChangedAt: new Date()
            })
          }
        ]
      });

      mockAuth.getUser
        .mockResolvedValueOnce({
          uid: 'admin1',
          email: 'admin1@test.com',
          displayName: 'Admin One',
          disabled: false
        })
        .mockResolvedValueOnce({
          uid: 'admin2',
          email: 'admin2@test.com',
          displayName: 'Admin Two',
          disabled: false
        });

      const admins = await roleManagementService.getAllAdmins();

      expect(admins).toHaveLength(2);
      expect(admins[0]).toMatchObject({
        uid: 'admin1',
        email: 'admin1@test.com',
        isAdmin: true
      });
    });

    it('should skip users not found in Auth', async () => {
      mockCollection.get.mockResolvedValue({
        docs: [
          { id: 'admin1', data: () => ({ isAdmin: true, markedForDeletion: false }) },
          { id: 'admin2', data: () => ({ isAdmin: true, markedForDeletion: false }) }
        ]
      });

      mockAuth.getUser
        .mockResolvedValueOnce({ uid: 'admin1', email: 'admin1@test.com' })
        .mockRejectedValueOnce(new Error('User not found'));

      const admins = await roleManagementService.getAllAdmins();

      expect(admins).toHaveLength(1);
      expect(admins[0].uid).toBe('admin1');
    });
  });

  describe('syncUserRole', () => {
    it('should sync role when Auth and Firestore are consistent', async () => {
      mockAuth.getUser.mockResolvedValue({
        uid: 'user123',
        customClaims: { isAdmin: false }
      });

      mockUserDoc.get.mockResolvedValue({
        data: () => ({ isAdmin: false })
      });

      const result = await roleManagementService.syncUserRole('user123');

      expect(result.status).toBe('consistent');
      expect(result.message).toContain('already consistent');
    });

    it('should update Firestore to match Auth when inconsistent', async () => {
      mockAuth.getUser.mockResolvedValue({
        uid: 'user123',
        customClaims: { isAdmin: true }
      });

      mockUserDoc.get.mockResolvedValue({
        data: () => ({ isAdmin: false })
      });

      const result = await roleManagementService.syncUserRole('user123');

      expect(result.status).toBe('synced');
      expect(mockUserDoc.set).toHaveBeenCalledWith(
        expect.objectContaining({
          isAdmin: true,
          role: 'admin'
        }),
        { merge: true }
      );
    });
  });
});
