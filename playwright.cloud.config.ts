import { defineConfig, devices } from '@playwright/test';

// The online features (forms, polls, games...) are tested against a build that believes Supabase is at
// https://shim.supabase.test. tests/cloud/shim.ts answers those calls from a real embedded Postgres running every
// migration, so the real screens run end to end with real database rules and no Supabase account.
//
//   NEXT_DIST_DIR=.next-cloud NEXT_PUBLIC_SUPABASE_URL=https://shim.supabase.test \
//   NEXT_PUBLIC_SUPABASE_ANON_KEY=shim-anon-key-for-browser-tests-only pnpm build
//   pnpm test:cloud
const PORT = Number(process.env.CLOUD_PORT || 3300);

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
  webServer: {
    command: `pnpm --filter @banao/web exec next start -p ${PORT}`,
    env: { NEXT_DIST_DIR: '.next-cloud' },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120000
  }
});
