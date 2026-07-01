import { expect, test } from '@playwright/test';
import { registerUser } from './fixtures/auth';

test.describe('Marketplace', () => {
  test('shows catalog and installs CRM trial', async ({ page }) => {
    await registerUser(page);

    await page.getByRole('link', { name: 'Marketplace' }).click();
    await page.waitForURL('**/dashboard/marketplace');
    await expect(
      page.getByRole('heading', { name: 'Marketplace' }),
    ).toBeVisible();
    await expect(page.getByText('CRM').first()).toBeVisible();

    const crmCard = page
      .locator('div')
      .filter({ has: page.getByText('CRM', { exact: true }) })
      .filter({ has: page.getByRole('button', { name: 'Start trial' }) })
      .first();
    await crmCard.getByRole('button', { name: 'Start trial' }).click();

    await expect(crmCard.getByText('trial')).toBeVisible({ timeout: 10_000 });
  });

  test('shows CRM in sidebar after install via registry', async ({ page }) => {
    await registerUser(page);

    await page.getByRole('link', { name: 'Marketplace' }).click();
    const crmCard = page
      .locator('div')
      .filter({ has: page.getByText('CRM', { exact: true }) })
      .filter({ has: page.getByRole('button', { name: 'Start trial' }) })
      .first();
    await crmCard.getByRole('button', { name: 'Start trial' }).click();
    await expect(crmCard.getByText('trial')).toBeVisible({ timeout: 10_000 });

    await expect(page.getByRole('link', { name: 'CRM' })).toBeVisible({
      timeout: 10_000,
    });

    await page.getByRole('link', { name: 'CRM' }).click();
    await page.waitForURL('**/dashboard/crm');
    await expect(page.getByRole('heading', { name: 'CRM' })).toBeVisible();
  });

  test('shows subscribe button for paid addon after install', async ({
    page,
  }) => {
    await registerUser(page);

    await page.getByRole('link', { name: 'Marketplace' }).click();
    const crmCard = page
      .locator('div')
      .filter({ has: page.getByText('CRM', { exact: true }) })
      .filter({ has: page.getByRole('button', { name: 'Start trial' }) })
      .first();
    await crmCard.getByRole('button', { name: 'Start trial' }).click();

    await expect(
      crmCard.getByRole('button', { name: 'Subscribe & pay' }),
    ).toBeVisible({ timeout: 10_000 });
  });
});
