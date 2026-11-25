'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { shouldDismissSheet } from '@/lib/ui/sheet';

// When one sheet hands off to another (Tabs -> Tools) the opener is momentarily unreachable. The next sheet
// inherits it so closing the last sheet still returns focus to the button the person started from.
let handoffOpener: HTMLElement | null = null;

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** 'first' focuses the first control in the body (e.g. a search box); 'none' focuses the sheet itself. */
  initialFocus?: 'first' | 'none';
  /** Taller sheet for long lists. */
  tall?: boolean;
}

/**
 * A modal sheet that slides up from the bottom. Close it with the ✕, Escape, a tap on the dimmed
 * background, or by dragging the handle down. Focus moves in, is trapped while open, and returns to
 * whatever opened it. It lifts above the on-screen keyboard and respects the home-indicator safe area.
 */
export function BottomSheet({ open, onClose, title, children, initialFocus = 'first', tall = false }: BottomSheetProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const [dragPx, setDragPx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [viewport, setViewport] = useState<{ height: number; keyboardInset: number } | null>(null);
  const drag = useRef<{ startY: number; lastY: number; lastT: number; velocity: number } | null>(null);

  // Focus in on open, back to the opener on close.
  useEffect(() => {
    if (!open) return;
    const active = document.activeElement as HTMLElement | null;
    // A button inside a sheet that is closing (the tap that opened this one) is about to disappear: not a place to return to.
    const inClosingSheet = Boolean(active?.closest?.('[data-closing]'));
    previouslyFocused.current = active && active !== document.body && !inClosingSheet ? active : handoffOpener;
    const panel = panelRef.current;
    requestAnimationFrame(() => {
      if (!panel) return;
      const inBody = initialFocus === 'first' ? panel.querySelector<HTMLElement>(`[data-sheet-body] :is(${FOCUSABLE})`) : null;
      (inBody ?? panel).focus();
    });
    return () => {
      handoffOpener = previouslyFocused.current;
      setTimeout(() => {
        handoffOpener = null;
      }, 0);
      previouslyFocused.current?.focus?.();
    };
  }, [open, initialFocus]);

  // If focus falls to the page while the sheet is open (the focused row was removed, a button became disabled),
  // bring it back to the sheet so keyboard and screen-reader users are never left outside it.
  useEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    const rescue = new MutationObserver(() => {
      if (document.activeElement !== document.body && document.activeElement !== null) return;
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]:not([data-closing])');
      if (dialogs[dialogs.length - 1] === panel) panel.focus();
    });
    rescue.observe(panel, { childList: true, subtree: true });
    return () => rescue.disconnect();
  }, [open]);

  // Escape must work even when focus has dropped to the page (a focused button that just became disabled,
  // a tap on plain text). Only the topmost sheet answers, so a Send sheet over the Tray closes alone.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const onDocKey = (e: KeyboardEvent) => {
      const panel = panelRef.current;
      if (e.key !== 'Escape' || !panel || panel.contains(e.target as Node)) return; // the sheet's own handler has it
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]:not([data-closing])');
      if (dialogs[dialogs.length - 1] !== panel) return;
      e.preventDefault();
      onCloseRef.current();
    };
    document.addEventListener('keydown', onDocKey);
    return () => document.removeEventListener('keydown', onDocKey);
  }, [open]);

  // Lift above the on-screen keyboard: the visual viewport shrinks while the layout viewport does not.
  useEffect(() => {
    if (!open) return;
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () =>
      setViewport({ height: vv.height, keyboardInset: Math.max(0, window.innerHeight - vv.height - vv.offsetTop) });
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
      setViewport(null);
    };
  }, [open]);

  // Stay on screen for the length of the exit animation, then go.
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const timer = setTimeout(() => setMounted(false), 200);
    return () => clearTimeout(timer);
  }, [open]);
  if (!open && !mounted) return null;
  const closing = !open;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== 'Tab') return;
    // keep Tab inside the sheet
    const focusables = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (focusables.length === 0) {
      e.preventDefault();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;
    if (e.shiftKey && (active === first || active === panelRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return; // the ✕ is not a drag handle
    drag.current = { startY: e.clientY, lastY: e.clientY, lastT: e.timeStamp, velocity: 0 };
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dt = Math.max(1, e.timeStamp - d.lastT);
    d.velocity = (e.clientY - d.lastY) / dt;
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    setDragPx(Math.max(0, e.clientY - d.startY));
  };
  const endDrag = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (!d) return;
    const dy = Math.max(0, e.clientY - d.startY);
    const height = panelRef.current?.getBoundingClientRect().height ?? 0;
    if (shouldDismissSheet(dy, d.velocity, height)) {
      setDragPx(0);
      onClose();
    } else {
      setDragPx(0);
    }
  };

  const maxHeight = viewport ? `${Math.floor(viewport.height * (tall ? 0.94 : 0.88))}px` : tall ? '94dvh' : '88dvh';

  return (
    <div className="fixed inset-0 z-50" onKeyDown={onKeyDown} inert={closing}>
      <div className={`absolute inset-0 bg-black/50 ${closing ? 'backdrop-out' : 'backdrop-in'}`} onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-closing={closing ? '' : undefined}
        tabIndex={-1}
        style={{
          bottom: viewport?.keyboardInset ?? 0,
          maxHeight,
          transform: dragPx ? `translateY(${dragPx}px)` : undefined,
          transition: dragging ? 'none' : 'transform 180ms ease-out'
        }}
        className={`${closing ? 'sheet-exit' : 'sheet-enter'} absolute inset-x-0 flex flex-col rounded-t-3xl border-2 border-b-0 border-pop-ink bg-surface text-text-primary shadow-toon focus:outline-none dark:border-black`}
      >
        <div
          className="shrink-0 touch-none select-none px-4 pb-1 pt-2"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <div className="mx-auto h-1.5 w-10 rounded-full bg-border-strong" aria-hidden="true" />
          <div className="flex items-center justify-between gap-2 pt-1.5">
            <h2 id={titleId} className="min-w-0 truncate font-display text-[19px] font-extrabold text-text-primary">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text-secondary active:bg-canvas"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          data-sheet-body
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-1"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
