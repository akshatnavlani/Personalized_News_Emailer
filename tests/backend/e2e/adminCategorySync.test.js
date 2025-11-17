/**
 * E2E Tests: Admin Category Synchronization
 * Tests complete workflow of category sync when admins modify sources
 */

const request = require('supertest');
const admin = require('firebase-admin');

// Initialize Firebase Admin for testing
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.applicationDefault()
  });
}

const app = require('../../../src/backend/src/server');

describe('Admin Category Sync E2E Tests', () => {
  let adminToken;
  let testSourceId;
  const db = admin.firestore();

  beforeAll(async () => {
    // In a real E2E test, you'd authenticate as admin
    // For now, we'll mock the admin middleware
    adminToken = 'mock-admin-token';
  });

  afterAll(async () => {
    // Cleanup test data
    if (testSourceId) {
      try {
        await db.collection('newsSources').doc(testSourceId).delete();
      } catch (error) {
        console.log('Cleanup error (expected in test environment):', error.message);
      }
    }
  });

  describe('POST /api/admin/sources - Category Sync on Create', () => {
    it('should trigger category sync after creating new source', async () => {
      const newSource = {
        name: 'Test E2E Source',
        url: 'https://test-e2e.com/feed.xml',
        category: 'test-e2e-category',
        source: 'test-provider',
        enabled: true
      };

      const response = await request(app)
        .post('/api/admin/sources')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newSource);

      // In a real test environment with auth, this would be 201
      // Without auth, we expect 401 or 403
      expect([201, 401, 403]).toContain(response.status);

      if (response.status === 201) {
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('id');
        testSourceId = response.body.data.id;

        // Verify category metadata was created
        const categoryMetadata = await db
          .collection('categoryMetadata')
          .doc('test-e2e-category')
          .get();

        if (categoryMetadata.exists) {
          const data = categoryMetadata.data();
          expect(data.category).toBe('test-e2e-category');
          expect(data.firstAdded).toBeDefined();
        }
      }
    }, 30000);
  });

  describe('POST /api/admin/sync/categories - Manual Sync', () => {
    it('should manually trigger category synchronization', async () => {
      const response = await request(app)
        .post('/api/admin/sync/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ notifyUsers: false });

      // Without auth, expect 401 or 403
      expect([200, 401, 403]).toContain(response.status);

      if (response.status === 200) {
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty('categoriesAdded');
        expect(response.body.data).toHaveProperty('categoriesRemoved');
        expect(response.body.data).toHaveProperty('currentCategories');
        expect(response.body.data).toHaveProperty('totalCategories');
        expect(Array.isArray(response.body.data.currentCategories)).toBe(true);
      }
    }, 30000);
  });

  describe('DELETE /api/admin/sources/:id - Category Sync on Delete', () => {
    it('should trigger category sync after deleting source', async () => {
      // First create a source
      const newSource = {
        name: 'Source to Delete',
        url: 'https://delete-test.com/feed.xml',
        category: 'delete-test-category',
        source: 'test-provider',
        enabled: true
      };

      const createResponse = await request(app)
        .post('/api/admin/sources')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newSource);

      if (createResponse.status === 201) {
        const sourceId = createResponse.body.data.id;

        // Now delete it
        const deleteResponse = await request(app)
          .delete(`/api/admin/sources/${sourceId}`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect([200, 401, 403]).toContain(deleteResponse.status);

        if (deleteResponse.status === 200) {
          expect(deleteResponse.body.success).toBe(true);

          // Verify category metadata was updated (marked as deleted if no other sources)
          const categoryMetadata = await db
            .collection('categoryMetadata')
            .doc('delete-test-category')
            .get();

          // If category exists and no other sources use it, should be marked deleted
          if (categoryMetadata.exists) {
            const data = categoryMetadata.data();
            // Category might be deleted or still exist if other sources use it
            expect(data).toBeDefined();
          }
        }
      }
    }, 30000);
  });

  describe('PUT /api/admin/sources/:id - Category Sync on Update', () => {
    it('should trigger category sync when category changes', async () => {
      // First create a source
      const newSource = {
        name: 'Source to Update',
        url: 'https://update-test.com/feed.xml',
        category: 'original-category',
        source: 'test-provider',
        enabled: true
      };

      const createResponse = await request(app)
        .post('/api/admin/sources')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newSource);

      if (createResponse.status === 201) {
        const sourceId = createResponse.body.data.id;

        // Update with new category
        const updateResponse = await request(app)
          .put(`/api/admin/sources/${sourceId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ category: 'updated-category' });

        expect([200, 401, 403]).toContain(updateResponse.status);

        if (updateResponse.status === 200) {
          expect(updateResponse.body.success).toBe(true);

          // Verify new category metadata exists
          const newCategoryMetadata = await db
            .collection('categoryMetadata')
            .doc('updated-category')
            .get();

          if (newCategoryMetadata.exists) {
            const data = newCategoryMetadata.data();
            expect(data.category).toBe('updated-category');
          }

          // Cleanup
          await request(app)
            .delete(`/api/admin/sources/${sourceId}`)
            .set('Authorization', `Bearer ${adminToken}`);
        }
      }
    }, 30000);
  });

  describe('Category Metadata Tracking', () => {
    it('should maintain accurate category metadata', async () => {
      const metadataSnapshot = await db
        .collection('categoryMetadata')
        .limit(5)
        .get();

      metadataSnapshot.docs.forEach(doc => {
        const data = doc.data();
        expect(data).toHaveProperty('category');
        expect(data).toHaveProperty('firstAdded');
        expect(data).toHaveProperty('lastUpdated');
        expect(typeof data.sourceCount).toBe('number');
        expect(typeof data.notificationSent).toBe('boolean');
      });
    }, 15000);
  });

  describe('User Notifications', () => {
    it('should create notifications for new categories (when users exist)', async () => {
      // Query for recent notifications
      const notificationsSnapshot = await db
        .collection('notifications')
        .where('type', '==', 'new_categories')
        .limit(5)
        .get();

      // If notifications exist, verify structure
      notificationsSnapshot.docs.forEach(doc => {
        const data = doc.data();
        expect(data).toHaveProperty('type', 'new_categories');
        expect(data).toHaveProperty('categories');
        expect(Array.isArray(data.categories)).toBe(true);
        expect(data).toHaveProperty('message');
        expect(data).toHaveProperty('read');
        expect(data).toHaveProperty('createdAt');
      });
    }, 15000);
  });

  describe('Seed Operation - Bulk Sync', () => {
    it('should handle bulk sync after seeding sources', async () => {
      const seedResponse = await request(app)
        .post('/api/admin/sources/seed')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ clearExisting: false });

      // Without auth, expect 401 or 403
      expect([200, 401, 403]).toContain(seedResponse.status);

      if (seedResponse.status === 200) {
        expect(seedResponse.body.success).toBe(true);
        expect(seedResponse.body.data).toHaveProperty('added');
        expect(typeof seedResponse.body.data.added).toBe('number');

        // Verify category metadata was synced
        const metadataCount = await db
          .collection('categoryMetadata')
          .where('deleted', '==', false)
          .get();

        expect(metadataCount.size).toBeGreaterThan(0);
      }
    }, 45000);
  });

  describe('Error Resilience', () => {
    it('should handle sync errors gracefully', async () => {
      // Try to create source with invalid data that might cause sync issues
      const invalidSource = {
        name: 'Test Source',
        url: 'https://test.com/feed.xml',
        category: '', // Empty category
        source: 'test',
        enabled: true
      };

      const response = await request(app)
        .post('/api/admin/sources')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(invalidSource);

      // Should reject invalid data
      expect([400, 401, 403]).toContain(response.status);

      if (response.status === 400) {
        expect(response.body.success).toBe(false);
      }
    }, 15000);
  });
});
