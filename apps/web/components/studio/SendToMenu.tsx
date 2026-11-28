'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Send } from 'lucide-react';
import { compatibleTools, type ToolLike, type TrayItem } from '@/lib/studio/tray';

/** Above this many possible targets the menu shows a filter box (some results fit 80+ tools). */
const FILTER_THRESHOLD = 6;
const POPOVER_WIDTH = 320;
const VIEWPORT_MARGIN = 8;
const GAP = 6;

interface Placement {
  left: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
}

interface SendToMenuProps {
  items: TrayItem[];
  tools: ToolLike[];
  /** The tool the item came from; sending a result back into the same tool is rarely wanted. */
  excludeSlug?: string;
  onPick: (item: TrayItem, slug: string) => void;
  /** Visual size: result actions use the compact one, Tray rows the plain one. */
  compact?: boolean;
}

/** "Send to…": lists the tools that can take each item and opens the chosen one with it filled in. */
export function SendToMenu({ items, tools, excludeSlug, onPick, compact = true }: SendToMenuProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [placement, setPlacement] = useState<Placement | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Only work out compatibility while the menu is open (it scans every tool).
  const allGroups = useMemo(
    () => (open ? items.map((item) => ({ item, targets: compatibleTools(item, tools, excludeSlug) })) : []),
    [open, items, tools, excludeSlug]
  );
  const totalTargets = allGroups.reduce((n, g) => n + g.targets.length, 0);
  const showFilter = totalTargets > FILTER_THRESHOLD;
  const needle = query.trim().toLowerCase();
  const groups = needle
    ? allGroups.map((g) => ({ ...g, targets: g.targets.filter((t) => t.title.toLowerCase().includes(needle)) }))
    : allGroups;

  // The popover is positioned against the viewport (position: fixed), so a scrolling or overflow-hidden
  // ancestor (the Tray drawer, the result pane) can never clip it.
  const place = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const left = Math.min(
      Math.max(VIEWPORT_MARGIN, rect.right - POPOVER_WIDTH),
      window.innerWidth - POPOVER_WIDTH - VIEWPORT_MARGIN
    );
    const roomBelow = window.innerHeight - rect.bottom - VIEWPORT_MARGIN;
    const roomAbove = rect.top - VIEWPORT_MARGIN;
    if (roomBelow >= 240 || roomBelow >= roomAbove) {
      setPlacement({ left, top: rect.bottom + GAP, maxHeight: Math.min(360, roomBelow - GAP) });
    } else {
      setPlacement({ left, bottom: window.innerHeight - rect.top + GAP, maxHeight: Math.min(360, roomAbove - GAP) });
    }
  };

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!rootRef.current?.contains(target) && !popoverRef.current?.contains(target)) setOpen(false);
    };
    // A fixed popover would drift away from its button when the page moves, so follow the button.
    // Never close just because something scrolled: after a run the result is smooth-scrolled into view,
    // which would dismiss a menu opened a moment later. Only close if the button has left the screen.
    let frame = 0;
    const reposition = () => {
      frame = 0;
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect || rect.bottom < 0 || rect.top > window.innerHeight) {
        setOpen(false);
        return;
      }
      place();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(reposition);
    };
    const onScroll = (e: Event) => {
      if (!popoverRef.current?.contains(e.target as Node)) schedule();
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', schedule);
    // move focus into the popover (the filter when there is one) so it works from the keyboard straight away
    requestAnimationFrame(() =>
      popoverRef.current?.querySelector<HTMLElement>('input[type="search"], [role="menuitem"]')?.focus()
    );
    return () => {
      if (frame) cancelAnimationFrame(frame);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', schedule);
    };
  }, [open]);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  const toggle = () => {
    if (!open) place();
    setOpen((v) => !v);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
      return;
    }
    if (e.key === 'Tab') {
      setOpen(false); // let focus move on naturally; a menu should not trap or stay open behind it
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;

    const entries = Array.from(popoverRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    if (entries.length === 0) return;
    const at = entries.indexOf(document.activeElement as HTMLElement);
    if ((e.key === 'Home' || e.key === 'End') && at < 0) return; // in the filter box these keep their text-editing meaning

    e.preventDefault();
    let next = 0;
    if (e.key === 'ArrowDown') next = (at + 1) % entries.length;
    else if (e.key === 'ArrowUp') next = at <= 0 ? entries.length - 1 : at - 1;
    else if (e.key === 'End') next = entries.length - 1;
    entries[next].focus();
  };

  const hasTargets = groups.some((g) => g.targets.length > 0);
  const noneAtAll = totalTargets === 0;

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        className={`inline-flex items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-surface font-bold text-text-primary transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black ${
          compact ? 'h-9 px-3 text-[12px] shadow-toon-sm' : 'h-8 px-2.5 text-[12px]'
        }`}
      >
        <Send className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Send to…</span>
      </button>

      {/* Drawn at the top of the page (a portal), so no ancestor with a transform or animation can move it off-screen. */}
      {open && placement && createPortal(
        <div
          ref={popoverRef}
          style={{
            position: 'fixed',
            left: placement.left,
            top: placement.top,
            bottom: placement.bottom,
            width: POPOVER_WIDTH,
            maxHeight: placement.maxHeight
          }}
          className="fixed z-50 flex flex-col rounded-xl border-2 border-pop-ink bg-surface shadow-toon-sm dark:border-black"
        >
          {showFilter && (
            <div className="p-1.5">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Filter tools"
                placeholder={`Filter ${totalTargets} tools`}
                className="toon-input h-9 w-full rounded-lg px-2.5 text-[13px] font-semibold text-text-primary placeholder:text-text-muted"
              />
            </div>
          )}

          {noneAtAll ? (
            <p className="px-3 py-3 text-[12.5px] font-semibold leading-snug text-text-muted">
              No tool in the library can take this yet.
            </p>
          ) : !hasTargets ? (
            <p className="px-3 py-3 text-[12.5px] font-semibold leading-snug text-text-muted">
              No tool matches &ldquo;{query.trim()}&rdquo;. Try a shorter word.
            </p>
          ) : (
            <div role="menu" aria-label="Send to a tool" className="pop-in min-h-0 origin-top overflow-y-auto p-1">
              {groups.map(({ item, targets }) =>
                targets.length === 0 ? null : (
                  <div key={item.id} role="group" aria-label={item.name}>
                    {items.length > 1 && (
                      <p className="truncate px-3 pb-1 pt-2 text-[11px] font-extrabold uppercase tracking-wider text-text-muted">
                        {item.kind === 'file' ? 'File' : 'Text'}: {item.name}
                      </p>
                    )}
                    {targets.map((target) => (
                      <button
                        key={`${item.id}:${target.slug}`}
                        type="button"
                        role="menuitem"
                        tabIndex={-1}
                        onClick={() => {
                          setOpen(false);
                          onPick(item, target.slug);
                        }}
                        className="flex w-full flex-col rounded-lg px-3 py-1.5 text-left hover:bg-canvas focus-visible:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <span className="truncate text-[13px] font-bold text-text-primary">{target.title}</span>
                        <span className="truncate text-[11px] font-semibold text-text-muted">
                          Fills &ldquo;{target.field.label || target.field.id}&rdquo;
                        </span>
                      </button>
                    ))}
                  </div>
                )
              )}
            </div>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}
