'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Inbox, Search } from 'lucide-react';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { compatibleTools, type ToolLike, type TrayItem } from '@/lib/studio/tray';

const FILTER_THRESHOLD = 6;

interface SendSheetProps {
  open: boolean;
  onClose: () => void;
  items: TrayItem[];
  tools: ToolLike[];
  /** The tool the result came from; sending it back into the same tool is rarely wanted. */
  excludeSlug?: string;
  /** When given, the sheet also offers to keep the items in the Tray. */
  onKeep?: () => void;
  onPick: (item: TrayItem, slug: string) => void;
}

/** One place to decide what to do with a result: keep it in the Tray, or open it in another tool. */
export function SendSheet({ open, onClose, items, tools, excludeSlug, onKeep, onPick }: SendSheetProps) {
  const [query, setQuery] = useState('');
  const [kept, setKept] = useState(false);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setKept(false);
    }
  }, [open]);

  const groups = useMemo(
    () => (open ? items.map((item) => ({ item, targets: compatibleTools(item, tools, excludeSlug) })) : []),
    [open, items, tools, excludeSlug]
  );
  const total = groups.reduce((n, g) => n + g.targets.length, 0);
  const needle = query.trim().toLowerCase();
  const shown = needle
    ? groups.map((g) => ({ ...g, targets: g.targets.filter((t) => t.title.toLowerCase().includes(needle)) }))
    : groups;
  const anyShown = shown.some((g) => g.targets.length > 0);

  const heading = (text: string) => (
    <h3 className="px-1 pb-2 pt-4 text-[11px] font-extrabold uppercase tracking-wider text-text-muted">{text}</h3>
  );

  return (
    <BottomSheet open={open} onClose={onClose} title="Send" tall initialFocus="none">
      {onKeep && (
        <section aria-label="Keep in Tray">
          {heading('Keep in Tray')}
          <button
            type="button"
            disabled={kept}
            onClick={() => {
              onKeep();
              setKept(true);
            }}
            className="flex min-h-14 w-full items-center gap-3 rounded-xl border-2 border-pop-ink bg-pop-sun px-3.5 text-left text-pop-ink disabled:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black"
          >
            <Inbox className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-[15px] font-extrabold">{kept ? 'Added to Tray' : 'Add to Tray'}</span>
              <span className="block truncate text-[12px] font-semibold text-pop-ink/70">{items.map((i) => i.name).join(', ')}</span>
            </span>
          </button>
        </section>
      )}

      <section aria-label="Open in another tool">
        {heading('Open in another tool')}
        {total === 0 ? (
          <p className="px-1 py-2 text-[14px] font-semibold leading-snug text-text-muted">No tool in the library can take this yet.</p>
        ) : (
          <>
            {total > FILTER_THRESHOLD && (
              <label className="relative mb-2 block">
                <span className="sr-only">Filter tools</span>
                <Search className="pointer-events-none absolute left-3.5 top-3.5 h-5 w-5 text-text-muted" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Filter ${total} tools`}
                  aria-label="Filter tools"
                  autoComplete="off"
                  className="toon-input h-12 w-full rounded-xl pl-11 pr-3 text-[16px] font-semibold text-text-primary placeholder:text-text-muted"
                />
              </label>
            )}
            {!anyShown ? (
              <p className="px-1 py-2 text-[14px] font-semibold leading-snug text-text-muted">
                No tool matches &ldquo;{query.trim()}&rdquo;. Try a shorter word.
              </p>
            ) : (
              shown.map(({ item, targets }) =>
                targets.length === 0 ? null : (
                  <div key={item.id} role="group" aria-label={item.name}>
                    {items.length > 1 && (
                      <p className="truncate px-1 pb-1 pt-2 text-[11px] font-extrabold uppercase tracking-wider text-text-muted">
                        {item.kind === 'file' ? 'File' : 'Text'}: {item.name}
                      </p>
                    )}
                    <ul className="stagger-in">
                      {targets.map((target) => (
                        <li key={`${item.id}:${target.slug}`}>
                          <button
                            type="button"
                            onClick={() => {
                              onPick(item, target.slug);
                              onClose();
                            }}
                            className="flex min-h-14 w-full flex-col justify-center rounded-xl px-3 text-left active:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                          >
                            <span className="truncate text-[15px] font-bold text-text-primary">{target.title}</span>
                            <span className="truncate text-[12px] font-semibold text-text-muted">
                              Fills &ldquo;{target.field.label || target.field.id}&rdquo;
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              )
            )}
          </>
        )}
      </section>
    </BottomSheet>
  );
}
