# Animation plans (from the Emil Kowalski skills audit)

Audit date 26 Nov 2026, commit `953bdc6`. Nothing in the source code was changed; these are plans for whoever implements them.

## The verdict
The motion in Banao Buzz is already better than most: shared motion tokens (`lib/motion.ts`), Framer Motion 14.14 with `LazyMotion` and `MotionConfig reducedMotion="user"`, a CSS motion kit with a reduced-motion block, hover-gated `.lift`, interruptible height collapses, springs, draggable bottom sheets with velocity, and `tap-highlight` / `touch-action` / 16 px inputs / `dvh` all handled. The fixes below are corrections at the edges, not a redesign.

## Plans (do in this order)
| # | Plan | Severity | Status |
|---|---|---|---|
| 001 | [Exits on ease-out](001-exit-easing.md) | HIGH | DONE |
| 002 | [Hover only where hover exists](002-hover-only-where-hover-exists.md) | HIGH | DONE |
| 003 | [Quiet the high-frequency surfaces](003-quiet-the-high-frequency-surfaces.md) | MEDIUM | DONE |
| 004 | [No `transition-all`](004-no-transition-all.md) | MEDIUM | DONE |
| 005 | [One set of motion curves](005-motion-tokens.md) | LOW | DONE |

001 and 002 are independent and small. 005 depends on 001 (it replaces the literals 001 writes). 003 changes tests that pin old behaviour; the plan lists them.

## Cleared (looked, and it is right)
Reduced motion (global + CSS), hover-gated `.lift`, `Collapse` (grid-template-rows, interruptible), bottom-sheet drag with velocity, phone Recents swipe (velocity-based), spring tokens, motion library version (shorthands accelerated), constant motion on `linear` (skeleton, marquee), mobile basics (zoom-on-focus, tap highlight, `touch-action`, safe areas).

## Missed opportunities (not planned; pick any you want)
1. **Games feel static.** Chess pieces snap to their new square; Ludo and Snakes tokens do glide (500 and 600 ms) but on plain `ease`. Slide chess pieces (FLIP, about 200 ms ease-out), switch the token glides to `--ease-in-out`, and give the dice a short tumble. Games are the playful corner of the site, so delight is welcome.
2. **Lists teleport on add and remove** in Share & Play: packing items, plans, expenses, poll options and form questions appear and vanish instantly. The existing `Collapse` and `riseIn` can do a 180 ms enter and exit.
3. **Moments of success have no payoff.** The rating saved ("Thank you!"), a form created and a trip joined show text only. The kit already has `.bump` and `AnimatedCheck` (rare moments are allowed delight).
4. **The phone Studio app opens from the centre**, not from the icon you tapped. Setting the `transform-origin` to the tapped icon would explain where the app came from.

## Which of the 17 installed skills apply to this project
See the message that came with this audit. Short version: use `improve-animations` and `find-animation-opportunities` (done), then `animation-performance` for plans 003/004, `choreograph` for missed opportunity 2, `gestures` for opportunity 4, `animate` to build 1 and 3, `review-animations` on every change before it ships, `break-ui` for stress tests, `mobile-native` for the phone pass. Not relevant: `animate-expo`, `write-swift`, `ask-sonner` (no React Native, Swift or Sonner here).
