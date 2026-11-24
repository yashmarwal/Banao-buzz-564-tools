/**
 * When Studio keyboard shortcuts may fire. Import-free so it is unit-tested directly.
 *
 * Alt+1…8 jump to a tab and Alt+W closes the active one. They must never steal normal typing:
 * on macOS and on several non-US layouts Option/AltGr+digit types real characters.
 */

export interface KeyLike {
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  repeat: boolean;
  isComposing: boolean;
  code: string;
}

export type StudioShortcut = { type: 'jump'; index: number } | { type: 'close' } | null;

export function isEditableElement(el: { tagName?: string; isContentEditable?: boolean } | null): boolean {
  if (!el) return false;
  const tag = (el.tagName || '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
}

export function studioShortcut(e: KeyLike, ctx: { editable: boolean; dialogOpen: boolean }): StudioShortcut {
  if (!e.altKey || e.ctrlKey || e.metaKey) return null; // Ctrl+Alt is AltGr on many layouts
  if (e.repeat || e.isComposing || ctx.editable || ctx.dialogOpen) return null;

  const digit = /^Digit([1-8])$/.exec(e.code);
  if (digit) return { type: 'jump', index: Number(digit[1]) - 1 };
  if (e.code === 'KeyW') return { type: 'close' };
  return null;
}
