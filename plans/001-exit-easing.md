# 001: Things that leave must leave on ease-out, not ease-in

Severity: HIGH · Category: Easing & duration · Stamped at commit `953bdc6` (the working tree has later, uncommitted changes; re-check line numbers)

## Why
Every dialog, sheet, notice and drawer in the product closes with an ease-in curve. Ease-in starts slow, so the moment the person is watching ("I pressed close") has no visible response for the first ~60 ms, and it feels sluggish. Entrances already use a good ease-out. Exits are the only thing left on the wrong curve. `cubic-bezier(0.4, 0, 1, 1)` is also an ease-in curve.

## Target values (copy exactly)
- Curve: `cubic-bezier(0.23, 1, 0.32, 1)` (strong ease-out).
- Durations: modal / sheet / drawer / banner exits 160–180 ms; backdrop 160 ms. Exits are a little faster than entrances, because the system's response should snap.

## Files and exact changes
`apps/web/app/globals.css` (line numbers at the stamped commit):

| Line | Current | Change to |
|---|---|---|
| 536 | `.sheet-exit { animation: sheet-out 200ms cubic-bezier(0.4, 0, 1, 1) both; }` | `animation: sheet-out 180ms cubic-bezier(0.23, 1, 0.32, 1) both;` |
| 540 | `.backdrop-out { animation: backdrop-out 200ms ease-in both; }` | `animation: backdrop-out 160ms cubic-bezier(0.23, 1, 0.32, 1) both;` |
| 616 | `.modal-out { animation: modal-out 180ms cubic-bezier(0.4, 0, 1, 1) both; }` | `animation: modal-out 160ms cubic-bezier(0.23, 1, 0.32, 1) both;` |
| 625 | `.banner-out { animation: banner-out 200ms ease-in both; }` | `animation: banner-out 160ms cubic-bezier(0.23, 1, 0.32, 1) both;` |
| 629 | `.drawer-out { animation: drawer-out 200ms ease-in both; }` | `animation: drawer-out 180ms cubic-bezier(0.23, 1, 0.32, 1) both;` |

`apps/web/components/studio/mobile/RecentsScreen.tsx`: in the `animate` object used while `closingAll` is true, the transition says `ease: 'easeIn'`. Change it to `ease: [0.23, 1, 0.32, 1]`.

## Do not
- Do not change the entrance classes (`.modal-in`, `.banner-in`, `.drawer-in`, ...). They are right.
- Do not touch `.equalizer-bar-*` (`ease-in-out` on a loop is correct for constant motion).
- Do not change the `useDelayedUnmount` hook's timeout. Check it: its unmount delay must be at least the longest exit above (180 ms). If it says 200, leave it.

## Verify
1. `pnpm test` and `PORT=3555 pnpm exec playwright test motion.spec` (those tests pin animation *names*, not curves, so they still pass).
2. Feel-check: open DevTools, Animations panel, slow to 10%, close a dialog and the Tray drawer. The first frames should already be moving fast.
3. `grep -n "ease-in\b\|cubic-bezier(0.4, 0, 1, 1)" apps/web/app/globals.css` returns only the equalizer lines.
