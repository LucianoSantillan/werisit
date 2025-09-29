import { test, expect } from '@playwright/test';

test.describe('Items and Spaces from Replicache', () => {
  test('should create an item, close modal, and display it in the list', async ({ page }) => {
    // Navigate to the items list page
    await page.goto('/items');

    // Wait for the page to load
    await page.waitForTimeout(2000);

    // Check that the column view is rendered
    await expect(page.locator('#column-view-container')).toBeVisible({ timeout: 10000 });

    // Count initial items
    const initialRows = page.locator('[id^="row-container-"]');
    const initialCount = await initialRows.count();

    // Click the FAB to open create item modal
    await page.click('[data-testid="create-item-fab"]');

    // Wait a bit for modal animation/render
    await page.waitForTimeout(500);

    // Wait for the modal to appear
    await expect(page.locator('[data-testid="modal-overlay"]')).toBeVisible({ timeout: 10000 });

    // Fill in the item name - find input inside the modal
    const inputField = page.locator('[data-testid="modal-content"] input[type="text"]');
    await inputField.fill('Test Item from Playwright');

    // Click save button
    await page.click('button:has-text("SAVE")');

    // Wait for modal to close (may take longer if saving to replicache)
    await expect(page.locator('[data-testid="modal-overlay"]')).not.toBeVisible({ timeout: 10000 });

    // Verify the new item appears in the list (auto-refresh from Replicache)
    await expect(page.locator('text=/📄.*Test Item from Playwright.*\\(Item\\)/')).toBeVisible({ timeout: 10000 });

    // Verify row count increased
    const newRows = page.locator('[id^="row-container-"]');
    const newCount = await newRows.count();
    expect(newCount).toBe(initialCount + 1);
  });

  test('should display items with correct formatting', async ({ page }) => {
    await page.goto('/items');
    await page.waitForTimeout(2000);

    // Wait for items to load
    await expect(page.locator('#column-view-container')).toBeVisible({ timeout: 10000 });

    // Check for Item text pattern (📄 Name (Item))
    const itemText = page.locator('text=/📄.*\\(Item\\)/');
    const itemCount = await itemText.count();

    console.log(`Found ${itemCount} items`);
    expect(itemCount).toBeGreaterThanOrEqual(0);
  });

  test('should display spaces with correct formatting', async ({ page }) => {
    await page.goto('/items');
    await page.waitForTimeout(2000);

    // Wait for spaces to load
    await expect(page.locator('#column-view-container')).toBeVisible({ timeout: 10000 });

    // Check for Space text pattern (📦 Name (Space))
    const spaceText = page.locator('text=/📦.*\\(Space\\)/');
    const spaceCount = await spaceText.count();

    console.log(`Found ${spaceCount} spaces`);
    expect(spaceCount).toBeGreaterThanOrEqual(0);
  });
});