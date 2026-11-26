# 003: Stop animating the things people do all day

Severity: MEDIUM · Category: Purpose & frequency, Performance · Stamped at commit `953bdc6`

## Why
Four surfaces animate every single time someone does something routine, so the delay adds up:
1. **The home tools grid** re-animates with Framer Motion `layout` on the whole 164-card grid each time the filter or the search text changes. Layout animations run on the main thread, and typing makes it fire repeatedly.
2. **Every page navigation** plays `.page-in` (320 ms, 10 px rise).
3. **Every Studio tab switch** plays `.view-in` (240 ms, 8 px rise) on the tool panel.
4. **The ⌘K palette** opens with the dialog `modal-in` (240 ms). It is opened many times a day by regular users.

Rule: things done 100+ times a day get no animation; tens of times a day get a drastic cut.

## Changes

### A. Home grid: `apps/web/app/page.tsx` (around lines 851 to 861)
Current:
```tsx
<motion.div layout className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
  <AnimatePresence mode="popLayout" initial={false}>
    {displayedTools.map(tool => (
      <motion.div key={tool.id} layout initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.22, ease: EASE }}>
```
Change to: remove both `layout` props; replace `AnimatePresence mode="popLayout"` with `AnimatePresence initial={false}`; keep a fade only: `initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12, ease: [0.23, 1, 0.32, 1] }}` (drop the scale).

### B. Page change: `apps/web/app/globals.css` line ~607
`.page-in { animation: page-in 320ms cubic-bezier(0.22, 1, 0.36, 1) both; }` becomes `animation: page-in 160ms cubic-bezier(0.23, 1, 0.32, 1) both;` and change the `page-in` keyframes (line ~603) `translateY(10px)` to `translateY(6px)`.

### C. Studio tab switch: `apps/web/components/studio/StudioShell.tsx` line ~113
`className={`h-full ${active ? 'view-in' : ''}`}` becomes `className="h-full"`. (The phone Studio keeps its own screen transitions; leave `MobileStudio.tsx` alone.)

### D. Palette: `apps/web/components/CommandPalette.tsx` line ~114
The dialog uses the `modal-in` class. Replace it with a new class `palette-in` defined in globals.css: `@keyframes palette-in { from { opacity: 0; } to { opacity: 1; } }` and `.palette-in { animation: palette-in 100ms ease-out both; }` (opacity only, no movement). Add `.palette-in` to the reduced-motion list near line 688. Leave the backdrop classes as they are.

## Tests that pin the old behaviour (update them in the same change)
- `tests/motion.spec.ts` line ~127: expects the Studio panel to have `animationName` `view-in`. Change it to expect `none`.
- line ~175: expects the palette `animationName` to be `modal-in`. Change to `palette-in`.
- `.page-in` tests (~136, ~241) only check the name, so they stay.

## Do not
Do not touch the AuthModal, RequestToolModal or ReviewPrompt (occasional dialogs keep `modal-in`).

## Verify
`pnpm exec playwright test motion.spec studio`, then: type quickly in the home search; the grid should settle without cards sliding around. Throttle CPU 4x in DevTools Performance and confirm no long frames while filtering.
