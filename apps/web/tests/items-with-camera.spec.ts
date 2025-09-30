import { test, expect } from '@playwright/test';

test.describe('Items with Camera Photo', () => {
  test('should take a photo, create an item, and display the image in the list', async ({ page, context }) => {
    // Grant camera permissions
    await context.grantPermissions(['camera']);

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

    // Wait for modal to appear
    await expect(page.locator('[data-testid="modal-overlay"]')).toBeVisible({ timeout: 10000 });

    // Fill in the item name
    const nameInput = page.locator('[data-testid="modal-content"] input[id="outlined-basic"]');
    await nameInput.fill('Item with Camera Photo');

    // Fill in the description
    const descriptionInput = page.locator('[data-testid="modal-content"] textarea[id="outlined-description"]');
    await descriptionInput.fill('This is a test item with a photo taken from the camera');

    // Mock the camera by intercepting getUserMedia
    await page.evaluate(() => {
      // Create a mock video stream
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        // Draw a test pattern on the canvas
        ctx.fillStyle = '#FF0000';
        ctx.fillRect(0, 0, 640, 480);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '48px Arial';
        ctx.fillText('TEST PHOTO', 200, 240);
      }

      // @ts-ignore
      const stream = canvas.captureStream();

      // Mock getUserMedia
      navigator.mediaDevices.getUserMedia = async () => stream;
    });

    // Click "Take Photo" button
    await page.click('button:has-text("Take Photo")');

    // Wait for camera to open (video element should appear)
    await expect(page.locator('video')).toBeVisible({ timeout: 5000 });

    // Wait a bit for video stream to initialize
    await page.waitForTimeout(500);

    // Click "Capture" button
    await page.click('button:has-text("Capture")');

    // Wait for camera to close and preview to appear
    await expect(page.locator('video')).not.toBeVisible({ timeout: 5000 });
    await expect(page.locator('img[alt="Preview"]')).toBeVisible({ timeout: 5000 });

    // Verify the preview image has a data URL (base64)
    const previewSrc = await page.locator('img[alt="Preview"]').getAttribute('src');
    expect(previewSrc).toContain('data:image');

    // Click save button
    await page.click('button:has-text("SAVE")');

    // Wait for modal to close
    await expect(page.locator('[data-testid="modal-overlay"]')).not.toBeVisible({ timeout: 10000 });

    // Verify the new item appears in the list
    await expect(page.locator('text=/📄.*Item with Camera Photo.*\\(Item\\)/')).toBeVisible({ timeout: 10000 });

    // Verify row count increased
    const newRows = page.locator('[id^="row-container-"]');
    const newCount = await newRows.count();
    expect(newCount).toBe(initialCount + 1);

    // Verify the item displays with an image in the list
    // Find the row container for our new item
    const itemRow = page.locator('[id^="row-container-"]').filter({ hasText: 'Item with Camera Photo' });
    await expect(itemRow).toBeVisible();

    // Verify the image is displayed within the row
    const itemImage = itemRow.locator('img');
    await expect(itemImage).toBeVisible({ timeout: 5000 });

    // Verify the image has a src attribute with data URL
    const itemImageSrc = await itemImage.getAttribute('src');
    expect(itemImageSrc).toContain('data:image');

    // Note: Description verification would require checking the backend schema supports it
    // For now, we verify the description field exists in the form
  });

  test('should allow retaking a photo before saving', async ({ page, context }) => {
    // Grant camera permissions
    await context.grantPermissions(['camera']);

    await page.goto('/items');
    await page.waitForTimeout(2000);

    // Click the FAB to open create item modal
    await page.click('[data-testid="create-item-fab"]');
    await expect(page.locator('[data-testid="modal-overlay"]')).toBeVisible({ timeout: 10000 });

    // Fill in the item name
    const inputField = page.locator('[data-testid="modal-content"] input[type="text"]');
    await inputField.fill('Retake Photo Test');

    // Mock camera
    await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        ctx.fillStyle = '#00FF00';
        ctx.fillRect(0, 0, 640, 480);
      }

      // @ts-ignore
      const stream = canvas.captureStream();
      navigator.mediaDevices.getUserMedia = async () => stream;
    });

    // Take first photo
    await page.click('button:has-text("Take Photo")');
    await expect(page.locator('video')).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);
    await page.click('button:has-text("Capture")');

    // Verify preview appears
    await expect(page.locator('img[alt="Preview"]')).toBeVisible({ timeout: 5000 });

    // Click "Retake Photo" button
    await page.click('button:has-text("Retake Photo")');

    // Camera should open again
    await expect(page.locator('video')).toBeVisible({ timeout: 5000 });

    // Capture again
    await page.waitForTimeout(500);
    await page.click('button:has-text("Capture")');

    // Preview should still be visible
    await expect(page.locator('img[alt="Preview"]')).toBeVisible({ timeout: 5000 });

    // Save the item
    await page.click('button:has-text("SAVE")');
    await expect(page.locator('[data-testid="modal-overlay"]')).not.toBeVisible({ timeout: 10000 });

    // Verify item was created
    await expect(page.locator('text=/📄.*Retake Photo Test.*\\(Item\\)/')).toBeVisible({ timeout: 10000 });
  });

  test('should allow clearing a photo before saving', async ({ page, context }) => {
    // Grant camera permissions
    await context.grantPermissions(['camera']);

    await page.goto('/items');
    await page.waitForTimeout(2000);

    // Click the FAB to open create item modal
    await page.click('[data-testid="create-item-fab"]');
    await expect(page.locator('[data-testid="modal-overlay"]')).toBeVisible({ timeout: 10000 });

    // Fill in the item name
    const inputField = page.locator('[data-testid="modal-content"] input[type="text"]');
    await inputField.fill('Clear Photo Test');

    // Mock camera
    await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');

      if (ctx) {
        ctx.fillStyle = '#0000FF';
        ctx.fillRect(0, 0, 640, 480);
      }

      // @ts-ignore
      const stream = canvas.captureStream();
      navigator.mediaDevices.getUserMedia = async () => stream;
    });

    // Take a photo
    await page.click('button:has-text("Take Photo")');
    await expect(page.locator('video')).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(500);
    await page.click('button:has-text("Capture")');

    // Verify preview appears
    await expect(page.locator('img[alt="Preview"]')).toBeVisible({ timeout: 5000 });

    // Click the close/clear button (IconButton with Close icon)
    // The button is an IconButton with a Close icon, positioned absolutely near the preview
    const closeButton = page.locator('[data-testid="modal-content"]').locator('button').filter({ has: page.locator('svg[data-testid="CloseIcon"]') });
    await closeButton.click();

    // Preview should disappear
    await expect(page.locator('img[alt="Preview"]')).not.toBeVisible();

    // "Take Photo" button should be visible again
    await expect(page.locator('button:has-text("Take Photo")')).toBeVisible();

    // Save the item without a photo
    await page.click('button:has-text("SAVE")');
    await expect(page.locator('[data-testid="modal-overlay"]')).not.toBeVisible({ timeout: 10000 });

    // Verify item was created
    await expect(page.locator('text=/📄.*Clear Photo Test.*\\(Item\\)/')).toBeVisible({ timeout: 10000 });

    // Verify NO image is displayed in the row (since we cleared it)
    const itemRow = page.locator('[id^="row-container-"]').filter({ hasText: 'Clear Photo Test' });
    const itemImage = itemRow.locator('img');
    await expect(itemImage).not.toBeVisible();
  });

  test('should cancel camera capture without saving', async ({ page, context }) => {
    // Grant camera permissions
    await context.grantPermissions(['camera']);

    await page.goto('/items');
    await page.waitForTimeout(2000);

    // Click the FAB to open create item modal
    await page.click('[data-testid="create-item-fab"]');
    await expect(page.locator('[data-testid="modal-overlay"]')).toBeVisible({ timeout: 10000 });

    // Mock camera
    await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      // @ts-ignore
      const stream = canvas.captureStream();
      navigator.mediaDevices.getUserMedia = async () => stream;
    });

    // Open camera
    await page.click('button:has-text("Take Photo")');
    await expect(page.locator('video')).toBeVisible({ timeout: 5000 });

    // Click cancel
    await page.click('button:has-text("Cancel")');

    // Video should close
    await expect(page.locator('video')).not.toBeVisible({ timeout: 5000 });

    // No preview should appear
    await expect(page.locator('img[alt="Preview"]')).not.toBeVisible();

    // "Take Photo" button should be visible again
    await expect(page.locator('button:has-text("Take Photo")')).toBeVisible();
  });
});
