import { Page, expect } from '@playwright/test';

export interface TestUser {
  email: string;
  password: string;
  slug: string;
}

export function uniqueSlug(prefix: string): string {
  return `${prefix}${Date.now()}`.replace(/[^a-z0-9]/g, '').slice(0, 20);
}

export async function registerUser(page: Page): Promise<TestUser> {
  await page.addInitScript(() => {
    localStorage.setItem('saas-onboarding-tour-completed', 'true');
  });

  const slug = uniqueSlug('e2e');
  const email = `${slug}@example.com`;
  const password = 'Password1';
  const tenantName = `E2E Org ${slug}`;

  await page.goto('/register');
  await page.waitForTimeout(3_000);
  await page.locator('#firstName').fill('E2E');
  await page.locator('#lastName').fill('Tester');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.locator('#tenantName').fill(tenantName);
  await page.locator('#tenantSlug').fill(slug);
  const createAccount = page.getByRole('button', { name: 'Create account' });
  await expect(createAccount).toBeEnabled({ timeout: 30_000 });
  await createAccount.click();
  await page.waitForURL('**/dashboard');

  return { email, password, slug };
}

export async function loginUser(page: Page, user: TestUser): Promise<void> {
  await page.goto('/login');
  await page.locator('#email').fill(user.email);
  await page.locator('#password').fill(user.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/dashboard');
}
