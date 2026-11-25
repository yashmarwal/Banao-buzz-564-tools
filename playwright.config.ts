import { defineConfig, devices } from '@playwright/test';
import { localDay, REVIEW_KEY } from './apps/web/lib/feedback';

// The gate blocks Run in production builds without Supabase keys. Build the app for e2e with:
//   NEXT_PUBLIC_E2E_AUTH_BYPASS=1 pnpm build
// (the flag is ignored whenever Supabase is configured).
//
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
    // Tests run with motion switched off so they never wait on an animation. tests/motion.spec.ts turns it on.
    reducedMotion: 'reduce',
    // The review pop-up asks once a day after a task. Mark today as "already asked" so it never covers a button in
    // another test. tests/feedback.spec.ts starts without this and tests the pop-up itself.
    storageState: {
      cookies: [],
      origins: [{ origin: new URL(BASE_URL).origin, localStorage: [{ name: REVIEW_KEY, value: JSON.stringify({ lastAsked: localDay(new Date()) }) }] }],
    },
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: /(studio-mobile|rebuilt-tools-mobile)\.spec\.ts|[\\/]cloud[\\/]/,
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // A phone: touch, small screen, coarse pointer. Chromium engine, iPhone 13 shape.
      name: 'mobile',
      testMatch: /(studio-mobile|rebuilt-tools-mobile)\.spec\.ts/,
      use: (() => {
        const { defaultBrowserType: _ignored, ...phone } = devices['iPhone 13'];
        return phone;
      })(),
    },
  ],
  webServer: {
    command: `pnpm --filter @banao/web exec next start -p ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI && !process.env.PORT,
    timeout: 120000,
  },
});
