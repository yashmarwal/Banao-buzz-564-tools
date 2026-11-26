# 005: One set of motion curves, shared by CSS and Framer

Severity: LOW · Category: Cohesion & tokens · Stamped at commit `953bdc6` · Do after 001

## Why
The same few curves are typed by hand in about 20 places in `globals.css`, and a slightly different copy of the main one sits in two TypeScript files. They already almost match, so nothing looks wrong, but a future tweak has to be made in 20 places and will drift.

`cubic-bezier(0.22, 1, 0.36, 1)` appears at lines 413, 484, 485, 498, 532, 567, 572, 579, 607, 615, 624, 636, 651, 659, 684. `cubic-bezier(0.34, 1.56, 0.64, 1)` (overshoot) at 548 and 586. In TS: `lib/motion.ts` line 7 and `app/page.tsx` line 94 both define `[0.22, 1, 0.36, 1]`.

## Change
1. Add tokens to the `:root` block of `apps/web/app/globals.css`:
```css
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);      /* entering and leaving */
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);  /* moving on screen */
--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);   /* sheets and drawers */
--ease-pop: cubic-bezier(0.34, 1.56, 0.64, 1);   /* small playful overshoot */
```
2. Replace every literal `cubic-bezier(0.22, 1, 0.36, 1)` with `var(--ease-out)` and every `cubic-bezier(0.34, 1.56, 0.64, 1)` with `var(--ease-pop)`. The difference between 0.22/0.36 and 0.23/0.32 is not visible.
3. In `lib/motion.ts` set `EASE_OUT = [0.23, 1, 0.32, 1]` and add `EASE_POP = [0.34, 1.56, 0.64, 1]`. In `app/page.tsx` delete the local `EASE` and `import { EASE_OUT } from '@/lib/motion'` (replace uses of `EASE`).
4. In `globals.css` the equalizer bars keep `ease-in-out` and the skeleton/marquee keep `linear` (constant motion).
5. Add a unit test `scripts/test-phase42-motion-tokens.mjs`: read `globals.css`, assert there is no raw `cubic-bezier(0.22` anywhere, and that the four token values equal the numbers in `lib/motion.ts` (parse both).

## Do not
Do not change any duration. Do not change `.shake`'s special curve.

## Verify
`pnpm test`, `pnpm build`, and a before/after screen recording of: opening a dialog, the Tray drawer, a page navigation. They should look identical.
