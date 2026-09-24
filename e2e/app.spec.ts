import { expect, test } from '@playwright/test';

test('home upload is keyboard reachable and accepts a local file', async ({ page }) => {
  await page.goto('/');

  const uploadTarget = page.getByRole('button', { name: /drop|arrastra|archivo/i }).first();
  await uploadTarget.focus();
  await expect(uploadTarget).toBeFocused();

  const fileInput = page.locator('input[type="file"]').first();
  await fileInput.setInputFiles({ name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('private local test') });
  await expect(page.getByText('note.txt')).toBeVisible();
});

test('quick trim link navigates to the video trim tool', async ({ page }) => {
  await page.goto('/');
  await page.locator('a[href="/video/trim"]').first().click();
  await expect(page).toHaveURL(/\/video\/trim$/);
});

test('root response includes defensive security headers', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.headers()['x-content-type-options']).toBe('nosniff');
  expect(response?.headers()['x-frame-options']).toBe('DENY');
});
