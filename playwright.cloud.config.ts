import { defineConfig, devices } from '@playwright/test';

// The online features (forms, polls, landing pages, games...) are tested against a build that talks to the local
// backend (scripts/cloud-dev-server.mjs): a real Postgres running every migration, behind Supabase's web calls. So the
// real screens run end to end with the real database rules, and no Supabase account is needed.
//
//   pnpm build:cloud     (once, and after code changes)
//   pnpm test:cloud
const PORT = Number(process.env.CLOUD_PORT || 3300);
const BACKEND_PORT = 54321;

export default defineConfig({
  testDir: './tests/cloud',
  fullyParallel: true,
  workers: process.env.CI ? 1 : 3,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
    reducedMotion: 'reduce'
  },
  projects: [
    { name: 'desktop', testIgnore: /.*\.phone\.spec\.ts/, use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', testMatch: /.*\.phone\.spec\.ts/, use: (() => { const { defaultBrowserType: _ignored, ...phone } = devices['iPhone 13']; return phone; })() }
  ],
  webServer: [
    {
      // The local backend: real Postgres, every migration applied, sign-up and function calls (scripts/cloud-dev-server.mjs).
      command: 'node scripts/cloud-dev-server.mjs',
      env: { CLOUD_DEV_PORT: String(BACKEND_PORT), CLOUD_DEV_ADMIN: '1' },
      url: `http://127.0.0.1:${BACKEND_PORT}/__health`,
      reuseExistingServer: false,
      timeout: 120000
    },
    {
      command: `pnpm --filter @banao/web exec next start -p ${PORT}`,
      env: { NEXT_DIST_DIR: '.next-cloud' },
      url: `http://localhost:${PORT}`,
      reuseExistingServer: false,
      timeout: 120000
    }
  ]
});
