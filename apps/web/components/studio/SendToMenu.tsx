'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { compatibleTools, type ToolLike, type TrayItem } from '@/lib/studio/tray';

/** Above this many possible targets the menu shows a filter box (some results fit 80+ tools). */
const FILTER_THRESHOLD = 6;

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
  const rootRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    // move focus into the menu (the filter when there is one) so it works from the keyboard straight away
    requestAnimationFrame(() =>
      rootRef.current?.querySelector<HTMLElement>('input[type="search"], [role="menuitem"]')?.focus()
    );
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  const onMenuKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const entries = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    if (entries.length === 0) return;
    e.preventDefault();
    const at = entries.indexOf(document.activeElement as HTMLElement);
    const next = e.key === 'ArrowDown' ? (at + 1) % entries.length : (at - 1 + entries.length) % entries.length;
    entries[next].focus();
  };

  const hasTargets = groups.some((g) => g.targets.length > 0);
  const noneAtAll = totalTargets === 0;

  return (
    <div ref={rootRef} className="relative" onKeyDown={onMenuKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 rounded-lg border-2 border-pop-ink bg-surface font-bold text-text-primary transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black ${
          compact ? 'h-9 px-3 text-[12px] shadow-toon-sm' : 'h-8 px-2.5 text-[12px]'
        }`}
      >
        <Send className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Send to…</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Send to a tool"
          className="absolute right-0 top-full z-30 mt-1.5 max-h-80 w-80 overflow-y-auto rounded-xl border-2 border-pop-ink bg-surface p-1 shadow-toon-sm dark:border-black"
        >
          {showFilter && (
            <div className="sticky top-0 bg-surface p-1">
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
            groups.map(({ item, targets }) =>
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
            )
          )}
        </div>
      )}
    </div>
  );
}
