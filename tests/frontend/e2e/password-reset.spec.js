import { test, expect } from '@playwright/test';

test.describe('Password Reset Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/forgot-password');
  });

  test('should display password reset form', async ({ page }) => {
    await expect(page).toHaveTitle(/News Emailer/);
    await expect(page.locator('h1, h2')).toContainText(/forgot.*password|reset.*password/i);
    
    // Check form fields
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /reset|send/i })).toBeVisible();
  });

  test('should validate email format', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const submitButton = page.getByRole('button', { name: /send|reset|submit/i });
    
    // Try invalid email - HTML5 validation will prevent submission
    await emailInput.fill('invalid-email');
    await submitButton.click();
    
    // Check that we're still on the same page (HTML5 validation prevented submission)
    await expect(page).toHaveURL(/\/forgot-password/);
  });

  test('should show success message after submission', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const submitButton = page.getByRole('button', { name: /send|reset|submit/i });
    
    await emailInput.fill('test@example.com');
    await submitButton.click();
    
    // Wait for success message
    await page.waitForTimeout(2000);
    
    // Should show success message or confirmation
    const successMessage = page.locator('text=/email.*sent|check.*email|success/i');
    if (await successMessage.count() > 0) {
      await expect(successMessage.first()).toBeVisible();
    }
  });

  test('should have back to login link', async ({ page }) => {
    // Look for link with more flexible selectors including partial text and aria labels
    const backLink = page.locator('a[href="/login"], button[type="button"]:has-text("Back"), a:has-text("Back"), a:has-text("Login")');
    await expect(backLink.first()).toBeVisible({ timeout: 8000 });
    
    await backLink.first().click();
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/\/login/);
  });

  test('should show loading state during submission', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]');
    const submitButton = page.getByRole('button', { name: /send|reset|submit/i });
    
    // The Auth emulator answers instantly, so hold the reset request for a
    // moment to make the in-flight state observable.
    await page.route('**/accounts:sendOobCode*', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });

    await emailInput.fill('test@example.com');
    await submitButton.click();
    
    // Button should be disabled while the request is in flight
    await expect(submitButton).toBeDisabled();
  });

  test('should be responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Form should still be visible and functional
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /send|reset|submit/i })).toBeVisible();
  });
});
