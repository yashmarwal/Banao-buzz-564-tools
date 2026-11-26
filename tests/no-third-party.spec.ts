import { test, expect } from '@playwright/test';

/**
 * The privacy policy says opening our pages sends nothing to any other company: no Google Fonts, no analytics, no
 * embedded video or maps. This opens real pages in a real browser and lists every address the page asked for. If a
 * single one is not our own, the policy would be untrue.
 */
const PAGES = ['/', '/studio', '/tool/pdf-merger', '/tool/mortgage-amortization-calculator', '/categories/pdf', '/legal/privacy', '/legal/terms', '/legal/cookies', '/share', '/account'];

for (const path of PAGES) {
  test(`opening ${path} asks nobody but us for anything`, async ({ page, baseURL }) => {
    const own = new URL(baseURL!).origin;
    const asked = new Set<string>();
    page.on('request', (r) => {
      const url = r.url();
      if (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('about:')) return;
      asked.add(new URL(url).origin);
    });
    await page.goto(path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500); // late requests: pop-ups, lazy images, the service worker
    expect([...asked].filter((o) => o !== own), `other companies contacted from ${path}`).toEqual([]);
  });
}

test('the page text and styles name no other company font, script or tracker', async ({ page, request }) => {
  const html = await (await request.get('/')).text();
  for (const bad of ['fonts.googleapis.com', 'fonts.gstatic.com', 'googletagmanager.com', 'google-analytics.com', 'gtag(', 'doubleclick', 'facebook.net', 'hotjar', 'clarity.ms', 'recaptcha', 'maps.googleapis', 'youtube.com/embed', 'platform.twitter']) {
    expect(html, bad).not.toContain(bad);
  }
  await page.goto('/');
  const sheets = await page.evaluate(() => [...document.styleSheets].map((s) => { try { return [...s.cssRules].map((r) => r.cssText).join(' '); } catch { return ''; } }).join(' '));
  // addresses inside a stylesheet (fonts, images) must be our own; a data: picture is inside the file, not fetched
  const fetched = (sheets.match(/url\((?!["']?data:)[^)]*\)/g) ?? []).filter((u) => /https?:\/\//.test(u) && !/localhost|127\.0\.0\.1/.test(u));
  expect(fetched, 'a stylesheet loads something from another site').toEqual([]);
});
