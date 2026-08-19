import { expect, test } from '@playwright/test';
import { registerUser } from './fixtures/auth';

test.describe('Properties', () => {
  test('creates a property from the dashboard', async ({ page }) => {
    await registerUser(page);

    await page.getByRole('link', { name: 'Properties' }).click();
    await page.waitForURL('**/dashboard/properties/listing');
    await page.getByRole('link', { name: 'Add property' }).click();
    await page.waitForURL('**/dashboard/properties/new');

    const propertyName = `E2E Property ${Date.now()}`;
    await page.locator('#name').fill(propertyName);
    await page.locator('#type').selectOption('residential');
    await page.locator('#city').fill('Austin');
    await page.locator('#state').fill('TX');
    await page.getByRole('button', { name: 'Create property' }).click();

    await page.waitForURL('**/dashboard/properties/*');
    await expect(
      page.getByRole('heading', { name: propertyName }),
    ).toBeVisible();
  });
});
