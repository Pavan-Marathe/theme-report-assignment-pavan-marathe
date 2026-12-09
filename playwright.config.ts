import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '.env'), quiet: true });

// Credentials and URL come from .env locally and from repository secrets on CI.
for (const name of ['BASE_URL', 'CUSTOMER_EMAIL', 'CUSTOMER_PASSWORD']) {
  if (!process.env[name]) {
    throw new Error(`${name} is not set. Copy .env.example to .env and fill it in.`);
  }
}

export default defineConfig({
  testDir: './tests',

  // Run global setup once in headless mode before tests
  globalSetup: require.resolve('./global-setup'),

  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: process.env.BASE_URL,
    // Headless everywhere; use `pnpm test:headed` to watch a run.
    headless: true,
    // Load saved login session from global-setup
    storageState: 'playwright/.auth/user.json',

    // Evidence for every failed test (shown in the HTML report).
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
  },

  // Cross-browser test projects
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

  //   {
  //     name: 'firefox',
  //     use: { ...devices['Desktop Firefox'] },
  //   },

  //   {
  //     name: 'webkit',
  //     use: { ...devices['Desktop Safari'] },
  //   },
  ],
});