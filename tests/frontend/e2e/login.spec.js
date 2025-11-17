import { test, expect } from '@playwright/test';

test.describe('Login Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('should display login form', async ({ page }) => {
    await expect(page).toHaveTitle(/News Emailer/);
    
    // Check for h1 or h2 heading with flexible matching for mobile
    const heading = page.locator('h1, h2').first();
    await expect(heading).toBeVisible({ timeout: 8000 });
    
    // Check form fields
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  });

  test('should have remember me checkbox', async ({ page }) => {
    const rememberMeCheckbox = page.locator('input[type="checkbox"]');
    await expect(rememberMeCheckbox).toBeVisible();
    
    // Should be checked by default (based on implementation)
    await expect(rememberMeCheckbox).toBeChecked();
    
    // Should be uncheckable
    await rememberMeCheckbox.uncheck();
    await expect(rememberMeCheckbox).not.toBeChecked();
  });

  test('should show validation errors for empty fields', async ({ page }) => {
    const loginButton = page.getByRole('button', { name: /login|sign in/i });
    await loginButton.click();
    
    // Should show validation messages
    await page.waitForTimeout(500);
    const alerts = page.locator('[role="alert"], .alert, .error');
    await expect(alerts.first()).toBeVisible();
  });

  test('should toggle password visibility', async ({ page }) => {
    const passwordInput = page.locator('input[type="password"]').or(page.locator('input[type="text"]')).first();
    const toggleButton = page.getByRole('button', { name: /show|hide|toggle.*password/i }).or(page.locator('button[aria-label*="password"]'));
    
    // Password should be hidden initially
    await expect(passwordInput).toHaveAttribute('type', 'password');
    
    // Click toggle
    if (await toggleButton.count() > 0) {
      await toggleButton.first().click();
      // Should now be visible (type="text")
      const visibleInput = page.locator('input[type="text"]');
      await expect(visibleInput).toBeVisible();
    }
  });

  test('should navigate to registration page from link', async ({ page }) => {
    await page.click('text=/create.*account|sign up|register/i');
    await expect(page).toHaveURL(/\/register/);
  });

  test('should navigate to forgot password page', async ({ page }) => {
    await page.click('text=/forgot.*password/i');
    await expect(page).toHaveURL(/\/forgot-password/);
  });

  test('should show Google sign-in option', async ({ page }) => {
    const googleButton = page.getByRole('button', { name: /google|sign.*google/i });
    await expect(googleButton).toBeVisible();
  });

  test('should handle invalid credentials gracefully', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    const loginButton = page.getByRole('button', { name: /login|sign in/i });
    
    await emailInput.fill('invalid@example.com');
    await passwordInput.fill('WrongPassword123!');
    await loginButton.click();
    
    // Wait for error message
    await page.waitForTimeout(2000);
    
    // Should either show error or stay on login page
    const currentUrl = page.url();
    expect(currentUrl).toContain('/login');
  });

  test('should maintain form state when remember me is checked', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const rememberMeCheckbox = page.locator('input[type="checkbox"]');
    
    await emailInput.fill('test@example.com');
    await rememberMeCheckbox.check();
    
    // Form should maintain state
    await expect(emailInput).toHaveValue('test@example.com');
    await expect(rememberMeCheckbox).toBeChecked();
  });

  test('should be responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Form should still be visible and functional
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  });

  test('should have accessible form labels', async ({ page }) => {
    // Check for proper labels
    const emailLabel = page.locator('label:has-text("email")').or(page.locator('[for*="email"]'));
    const passwordLabel = page.locator('label:has-text("password")').or(page.locator('[for*="password"]'));
    
    await expect(emailLabel).toBeVisible();
    await expect(passwordLabel).toBeVisible();
  });
});
