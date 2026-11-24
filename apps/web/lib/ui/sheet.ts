/**
 * Rules for the phone UI. Import-free so they are unit-tested directly with node:test.
 */

/**
 * Should a bottom sheet close after the user lets go of a drag? A deliberate long drag (35% of the
 * sheet) closes it, and so does a quick downward flick that has travelled far enough to mean it.
 * Dragging up, or not moving at all, never closes.
 */
export function shouldDismissSheet(dragPx: number, velocityPxPerMs: number, sheetHeightPx: number): boolean {
  if (dragPx <= 0) return false;
  if (dragPx >= sheetHeightPx * 0.35) return true;
  return dragPx >= 90 && velocityPxPerMs >= 0.5;
}

/**
 * Which Studio to show. Phones (and a phone held sideways, which is wide but short with a touch screen)
 * get the mobile Studio. A short desktop window with a mouse is not a phone.
 */
export function shouldUseMobileShell(env: { width: number; height: number; coarsePointer: boolean }): boolean {
  return env.width < 768 || (env.coarsePointer && env.height < 500);
}
