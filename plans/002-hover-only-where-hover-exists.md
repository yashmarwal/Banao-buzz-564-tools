# 002: Hover styles only where a mouse exists (one-line config fix)

Severity: HIGH (leverage) · Category: Accessibility / touch · Stamped at commit `953bdc6`

## Why
On a phone, tapping something fires `:hover` and leaves it stuck until you tap elsewhere. The site has **276 `hover:` utilities** in components and pages, including 24 card/button lifts (`hover:-translate-y-0.5`). They are not wrapped in a hover-capability media query, so on touch devices a tapped card stays lifted, buttons keep their hover colour, and Studio icons look "pressed". The one place that does it right is `.lift` in globals.css (inside `@media (hover: hover)`).

Tailwind here is 3.4.19, which has a switch for exactly this.

## Change 1: `apps/web/tailwind.config.js`
Add one key next to `darkMode`:

```js
module.exports = {
  darkMode: 'class',
  // hover: styles apply only on devices that can really hover (not on a tap)
  future: { hoverOnlyWhenSupported: true },
  content: [
```

## Change 2: `apps/web/app/globals.css` (three hand-written hover rules)
Wrap each in the same media query used by `.lift`:

```css
/* line ~416 */
@media (hover: hover) and (pointer: fine) {
  .toon-press:hover { transform: translate(-1px, -1px); box-shadow: 5px 5px 0 var(--pop-ink); }
}
/* line ~489 */
@media (hover: hover) and (pointer: fine) {
  .card-hover:hover { transform: translateY(-2px); }
}
```
Keep the `.toon-press:active` rule outside the query: pressing must still give feedback on touch. Leave `.dark .bg-accent:hover` (line ~519) alone; it only sets a text colour.

## Do not
- Do not remove or rewrite any `hover:` class in the TSX files. The config switch does it all.
- Do not touch `:focus-visible` or `:active` styles.

## Verify
1. `pnpm build`, then in the phone Playwright project add this test (`tests/hover-touch.spec.ts`, name must match the phone project's `testMatch`, or run it with `--project=mobile` by adding the file name to that regex in `playwright.config.ts`): tap a tool card on `/` and assert `getComputedStyle(card).transform` is `none` afterwards.
2. Desktop check: hovering a tool card still lifts it (`tests/motion.spec.ts` already covers hover lifts).
3. Real device: tap cards and buttons on an actual phone; nothing should stay raised.
