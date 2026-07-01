import { expect, test } from '@playwright/test';
import { loginUser, registerUser } from './fixtures/auth';

test.describe('Authentication', () => {
  test('registers a new account and lands on dashboard', async ({ page }) => {
    const user = await registerUser(page);
    await expect(
      page.getByRole('heading', { name: /Welcome back/ }),
    ).toBeVisible();
    await expect(page.getByText(user.email)).toBeVisible();
  });

  test('logs out and signs back in', async ({ page }) => {
    const user = await registerUser(page);
    await page.getByRole('button', { name: 'Sign out' }).click();
    await page.waitForURL('**/login');
    await loginUser(page, user);
    await expect(
      page.getByRole('heading', { name: /Welcome back/ }),
    ).toBeVisible();
  });
});
