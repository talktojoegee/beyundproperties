import { defineConfig, devices } from '@playwright/test';
import path from 'path';

const workspaceRoot = path.join(__dirname, '../..');

export default defineConfig({
  testDir: path.join(__dirname, 'src'),
  testMatch: '**/*.spec.ts',
  testIgnore: ['**/node_modules/**', '**/dist/**'],
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:4300',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.PLAYWRIGHT_SKIP_SERVER
    ? undefined
    : [
        {
          command: 'pnpm exec nx serve api --configuration=production',
          url: 'http://localhost:3002/api/v1/health',
          reuseExistingServer: !process.env.CI,
          timeout: 180_000,
          cwd: workspaceRoot,
        },
        {
          command: 'pnpm dev:web',
          url: 'http://localhost:4300',
          reuseExistingServer: !process.env.CI,
          timeout: 180_000,
          cwd: workspaceRoot,
        },
      ],
});
