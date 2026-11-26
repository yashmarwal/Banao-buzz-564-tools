import { test, expect } from '@playwright/test';

/**
 * A tap on a phone fires :hover and leaves the thing stuck "hovered". Every hover rule in the page's stylesheets must
 * therefore sit inside a (hover: hover) media query, so it only applies on devices that can really hover.
 */
const ALLOWED = [/\.dark \.bg-accent:hover/]; // only sets a text colour, harmless if it sticks

for (const path of ['/', '/tool/pdf-merger', '/studio', '/categories/pdf']) {
  test(`every hover style on ${path} applies only where hovering exists`, async ({ page }) => {
    await page.goto(path);
    const loose = await page.evaluate(() => {
      const found: string[] = [];
      const visit = (rules: CSSRuleList, inHover: boolean) => {
        for (const r of Array.from(rules)) {
          if (r instanceof CSSMediaRule) visit(r.cssRules, inHover || /hover:\s*hover/.test(r.conditionText));
          else if (r instanceof CSSStyleRule && r.selectorText.includes(':hover') && !inHover) found.push(r.selectorText);
          else if ('cssRules' in r) visit((r as CSSGroupingRule).cssRules, inHover);
        }
      };
      for (const sheet of Array.from(document.styleSheets)) { try { visit(sheet.cssRules, false); } catch { /* another site's sheet: none here */ } }
      return found;
    });
    expect(loose.filter((s) => !ALLOWED.some((a) => a.test(s))), 'hover rules that would stick on a phone').toEqual([]);
  });
}

test('on a touch phone the hover media query is off, so none of the gated hover styles can apply', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });
  const page = await context.newPage();
  await page.goto('/');
  expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false);
  expect(await page.evaluate(() => matchMedia('(hover: none)').matches)).toBe(true);
  await context.close();
});
