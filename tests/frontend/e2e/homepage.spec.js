import { test, expect } from '@playwright/test';

test('homepage loads successfully', async ({ page }) => {
  await page.goto('/');
  
  // Update based on your actual app
  await expect(page).toHaveTitle(/News Emailer/);
});

test('navigation works', async ({ page }) => {
  await page.goto('/');
  
  // Example: Check if main container exists
  const mainContent = page.locator('#root');
  await expect(mainContent).toBeVisible();
});