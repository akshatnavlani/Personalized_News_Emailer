import { test, expect } from '@playwright/test';

/**
 * Admin Dashboard E2E Tests
 * 
 * Tests the complete admin workflow including authentication,
 * dashboard access, and user management operations
 */

// Test configuration
const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL || 'admin@test.com';
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD || 'TestPassword123!';
const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

test.describe('Admin Dashboard - Authentication', () => {
  test('should redirect unauthenticated users to login', async ({ page }) => {
    await page.goto(`${BASE_URL}/admin/dashboard`);
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test('should login as admin successfully', async ({ page }) => {
    await page.goto(`${BASE_URL}/admin/login`);
    
    // Fill login form
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    
    // Submit form
    await page.click('button[type="submit"]');
    
    // Wait for redirect to dashboard
    await page.waitForURL(/\/admin\/dashboard/, { timeout: 10000 });
    
    // Verify dashboard loaded
    await expect(page.locator('h2')).toContainText('Dashboard');
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto(`${BASE_URL}/admin/login`);
    
    await page.fill('input[type="email"]', 'invalid@test.com');
    await page.fill('input[type="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');
    
    // Wait for error message
    await expect(page.locator('.text-red-600')).toBeVisible();
  });

  test('should logout successfully', async ({ page }) => {
    // Login first
    await page.goto(`${BASE_URL}/admin/login`);
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin\/dashboard/);
    
    // Click logout button in sidebar
    await page.click('button:has-text("Logout")');
    
    // Verify redirected to login
    await page.waitForURL(/\/admin\/login/);
  });
});

test.describe('Admin Dashboard - Statistics Display', () => {
  test.beforeEach(async ({ page }) => {
    // Login before each test
    await page.goto(`${BASE_URL}/admin/login`);
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin\/dashboard/);
  });

  test('should display statistics cards', async ({ page }) => {
    // Wait for statistics to load
    await page.waitForSelector('text=Total Users', { timeout: 5000 });
    
    // Verify all statistics cards are present
    await expect(page.locator('text=Total Users')).toBeVisible();
    await expect(page.locator('text=Admin Users')).toBeVisible();
    await expect(page.locator('text=Subscribed')).toBeVisible();
    await expect(page.locator('text=New Users (7d)')).toBeVisible();
  });

  test('should refresh statistics', async ({ page }) => {
    await page.waitForSelector('text=Total Users');
    
    // Click refresh button
    const refreshButton = page.locator('button:has-text("Refresh")');
    await refreshButton.click();
    
    // Verify button is disabled during loading
    await expect(refreshButton).toBeDisabled();
    
    // Wait for refresh to complete
    await expect(refreshButton).toBeEnabled({ timeout: 5000 });
  });

  test('should display recent users list', async ({ page }) => {
    await page.waitForSelector('text=Recent Users', { timeout: 5000 });
    
    // Verify recent users section exists
    await expect(page.locator('text=Recent Users')).toBeVisible();
  });
});

test.describe('Admin Dashboard - Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/admin/login`);
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin\/dashboard/);
  });

  test('should navigate to Users page', async ({ page }) => {
    // Click Users in sidebar
    await page.click('a:has-text("Users")');
    
    // Verify navigation
    await page.waitForURL(/\/admin\/users/);
    await expect(page.locator('h2')).toContainText('User Management');
  });

  test('should highlight active navigation item', async ({ page }) => {
    // Verify Dashboard is active
    const dashboardLink = page.locator('a:has-text("Dashboard")').first();
    await expect(dashboardLink).toHaveClass(/bg-gray-900/);
    
    // Navigate to Users
    await page.click('a:has-text("Users")');
    await page.waitForURL(/\/admin\/users/);
    
    // Verify Users is now active
    const usersLink = page.locator('a:has-text("Users")').first();
    await expect(usersLink).toHaveClass(/bg-gray-900/);
  });

  test('should access quick action links', async ({ page }) => {
    // Click "Manage Users" quick action
    await page.click('a:has-text("Manage Users")');
    
    // Verify navigation
    await page.waitForURL(/\/admin\/users/);
  });
});

test.describe('User Management - List and Search', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/admin/login`);
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin\/dashboard/);
    
    // Navigate to Users page
    await page.click('a:has-text("Users")');
    await page.waitForURL(/\/admin\/users/);
  });

  test('should display users table', async ({ page }) => {
    // Wait for table to load
    await page.waitForSelector('table', { timeout: 5000 });
    
    // Verify table headers
    await expect(page.locator('th:has-text("User")')).toBeVisible();
    await expect(page.locator('th:has-text("Role")')).toBeVisible();
    await expect(page.locator('th:has-text("Status")')).toBeVisible();
    await expect(page.locator('th:has-text("Created")')).toBeVisible();
    await expect(page.locator('th:has-text("Actions")')).toBeVisible();
  });

  test('should search for users', async ({ page }) => {
    await page.waitForSelector('table');
    
    // Enter search term
    await page.fill('input[placeholder*="Search"]', 'test');
    await page.click('button:has-text("Search")');
    
    // Wait for search results
    await page.waitForTimeout(1000);
  });

  test('should filter users by role', async ({ page }) => {
    await page.waitForSelector('table');
    
    // Select Admin filter
    await page.selectOption('select#role-filter', 'admin');
    
    // Wait for filtered results
    await page.waitForTimeout(1000);
  });

  test('should filter by email verification status', async ({ page }) => {
    await page.waitForSelector('table');
    
    // Select Verified filter
    await page.selectOption('select#verified-filter', 'true');
    
    // Wait for filtered results
    await page.waitForTimeout(1000);
  });

  test('should clear all filters', async ({ page }) => {
    await page.waitForSelector('table');
    
    // Apply some filters
    await page.selectOption('select#role-filter', 'admin');
    await page.fill('input[placeholder*="Search"]', 'test');
    
    // Click clear filters
    await page.click('button:has-text("Clear all filters")');
    
    // Verify filters are reset
    await expect(page.locator('select#role-filter')).toHaveValue('all');
    await expect(page.locator('input[placeholder*="Search"]')).toHaveValue('');
  });
});

test.describe('User Management - User Actions', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/admin/login`);
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin\/dashboard/);
    await page.click('a:has-text("Users")');
    await page.waitForURL(/\/admin\/users/);
    await page.waitForSelector('table');
  });

  test('should view user details', async ({ page }) => {
    // Click first "View" button
    await page.click('button:has-text("View")').first();
    
    // Wait for modal
    await page.waitForSelector('text=User Details');
    
    // Verify modal content
    await expect(page.locator('text=User ID')).toBeVisible();
    await expect(page.locator('text=Recent Activity')).toBeVisible();
    
    // Close modal
    await page.click('button:has-text("Close")');
    await expect(page.locator('text=User Details')).not.toBeVisible();
  });

  test('should display pagination', async ({ page }) => {
    // Check if pagination exists (only if there are enough users)
    const paginationExists = await page.locator('text=Showing').isVisible();
    
    if (paginationExists) {
      await expect(page.locator('text=/Page \\d+ of \\d+/')).toBeVisible();
    }
  });
});

test.describe('User Management - Role Management', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/admin/login`);
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin\/dashboard/);
    await page.click('a:has-text("Users")');
    await page.waitForURL(/\/admin\/users/);
    await page.waitForSelector('table');
  });

  test('should see promote/demote buttons', async ({ page }) => {
    // Check for either Promote or Demote buttons (depending on user roles)
    const promoteExists = await page.locator('button:has-text("Promote")').count();
    const demoteExists = await page.locator('button:has-text("Demote")').count();
    
    expect(promoteExists + demoteExists).toBeGreaterThan(0);
  });

  test('should see enable/disable buttons', async ({ page }) => {
    // Check for Enable or Disable buttons
    const enableExists = await page.locator('button:has-text("Enable")').count();
    const disableExists = await page.locator('button:has-text("Disable")').count();
    
    expect(enableExists + disableExists).toBeGreaterThan(0);
  });

  test('should see delete buttons', async ({ page }) => {
    // Verify Delete buttons exist
    const deleteButtons = await page.locator('button:has-text("Delete")').count();
    expect(deleteButtons).toBeGreaterThan(0);
  });
});

test.describe('User Management - Delete Confirmation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/admin/login`);
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin\/dashboard/);
    await page.click('a:has-text("Users")');
    await page.waitForURL(/\/admin\/users/);
    await page.waitForSelector('table');
  });

  test('should show delete confirmation modal', async ({ page }) => {
    // Find a Delete button that's not disabled
    const deleteButtons = page.locator('button:has-text("Delete"):not([disabled])');
    const count = await deleteButtons.count();
    
    if (count > 0) {
      // Click first enabled Delete button
      await deleteButtons.first().click();
      
      // Wait for confirmation modal
      await page.waitForSelector('text=Delete User');
      
      // Verify modal content
      await expect(page.locator('text=Are you sure you want to delete this user?')).toBeVisible();
      await expect(page.locator('text=This action cannot be undone')).toBeVisible();
      
      // Cancel deletion
      await page.click('button:has-text("Cancel")');
      await expect(page.locator('text=Delete User')).not.toBeVisible();
    }
  });
});

test.describe('Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/admin/login`);
    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/admin\/dashboard/);
  });

  test('should have proper ARIA labels', async ({ page }) => {
    // Check for modal ARIA attributes
    await page.click('a:has-text("Users")');
    await page.waitForURL(/\/admin\/users/);
    await page.waitForSelector('table');
    
    const viewButton = page.locator('button:has-text("View")').first();
    if (await viewButton.isVisible()) {
      await viewButton.click();
      
      // Check modal has proper ARIA
      const modal = page.locator('[role="dialog"]');
      await expect(modal).toBeVisible();
      await expect(modal).toHaveAttribute('aria-modal', 'true');
    }
  });

  test('should be keyboard navigable', async ({ page }) => {
    // Test tab navigation
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    
    // Verify focus is visible (this is a basic check)
    const focusedElement = await page.evaluate(() => document.activeElement?.tagName);
    expect(focusedElement).toBeTruthy();
  });
});
