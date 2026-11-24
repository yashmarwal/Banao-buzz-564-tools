import { defineConfig, devices } from '@playwright/test';

// Allow the E2E run to use a free port so it never attaches to an unrelated
// server (e.g. another checkout already listening on 3000).
const PORT = Number(process.env.PORT || 3000);
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: `pnpm --filter @banao/web exec next start -p ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI && !process.env.PORT,
    timeout: 120000,
  },
});
