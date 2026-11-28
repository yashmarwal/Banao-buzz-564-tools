'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { Trash2, Workflow, X } from 'lucide-react';
import type { ToolItem } from '@banao/shared-types';
import { getToolGlyph } from '@/components/ToolGlyph';
import { shouldDismissRecent } from '@/lib/studio/phoneNav';
import { SPRING } from '@/lib/motion';
import { tileColour } from '@/lib/ui/tileColour';
import type { StudioTab } from '@/lib/studio/workspace';
import type { RecentPreview } from '@/lib/studio/phoneNav';

const CARD_OUT_MS = 280;
const CARD_STAGGER_MS = 70;

interface RecentsScreenProps {
  tabs: StudioTab[];
  activeId: string | null;
  titleFor: (tab: StudioTab) => string;
  categoryFor: (tab: StudioTab) => string;
  toolFor: (tab: StudioTab) => ToolItem | null;
  /** One line each app has said about itself (its result so far). */
  statuses: Record<string, RecentPreview | null>;
  onOpen: (id: string) => void;
  onClose: (id: string) => void;
  onCloseAll: () => void;
  onHome: () => void;
}

/**
 * Recent apps, like a phone's app switcher: every open app is a card. Tap one to go back to it exactly as you left it,
 * swipe it up (or tap ✕) to close it, or close them all.
 */
export function RecentsScreen({ tabs, activeId, titleFor, categoryFor, toolFor, statuses, onOpen, onClose, onCloseAll, onHome }: RecentsScreenProps) {
  const activeCard = useRef<HTMLLIElement>(null);
  // Letting go after a swipe must not also count as a tap on the card.
  const justDragged = useRef(false);
  // "Close all" lets every card fly off one after another first, and only then closes the apps.
  const [closingAll, setClosingAll] = useState(false);
  const reduceMotion = useReducedMotion();
  // The "No recent apps" message waits until the last card has finished leaving, so a card is never cut off mid-flight.
  const [emptyShown, setEmptyShown] = useState(tabs.length === 0);
  useEffect(() => { if (tabs.length > 0) setEmptyShown(false); }, [tabs.length]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const closeEverything = () => {
    if (closingAll) return;
    if (reduceMotion || tabs.length === 0) { onCloseAll(); return; }
    setClosingAll(true);
    timer.current = setTimeout(() => { onCloseAll(); setClosingAll(false); }, CARD_OUT_MS + Math.min(tabs.length - 1, 5) * CARD_STAGGER_MS + 40);
  };

  // Land on the app you were in, not the first card.
  useEffect(() => {
    activeCard.current?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, []);

  return (
    <section aria-label="Recent apps" className="flex h-full flex-col">
      <div className="flex shrink-0 items-end justify-between px-5 pb-1" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
        <h1 className="font-display text-[22px] font-extrabold tracking-tight text-text-primary">Recent apps</h1>
        <p className="pb-1 text-[12px] font-bold text-text-muted">Swipe a card up to close it</p>
      </div>

      {emptyShown ? (
        <div className="view-in flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
          <p className="font-display text-[18px] font-extrabold text-text-primary">No recent apps</p>
          <p className="text-[14px] font-semibold text-text-muted">Apps you open stay here, with your work in them, until you close them.</p>
          <button
            type="button"
            onClick={onHome}
            className="toon-press mt-1 flex min-h-12 items-center rounded-2xl border-2 border-pop-ink bg-accent px-6 font-display text-[14px] font-extrabold text-white shadow-toon-sm dark:border-black"
          >
            Go to Home
          </button>
        </div>
      ) : (
        <>
          <ul className="flex min-h-0 flex-1 snap-x snap-mandatory items-center gap-4 overflow-x-auto overflow-y-hidden px-[11vw] py-3">
            <AnimatePresence mode="popLayout" initial onExitComplete={() => setEmptyShown(tabs.length === 0)}>
              {tabs.map((tab, index) => {
                const active = tab.id === activeId;
                const tool = toolFor(tab);
                const Glyph = tool ? getToolGlyph(tool) : Workflow;
                const title = titleFor(tab);
                const preview = statuses[tab.id] ?? null;
                return (
                  <m.li
                    key={tab.id}
                    ref={active ? activeCard : undefined}
                    layout
                    drag="y"
                    dragDirectionLock
                    dragConstraints={{ top: 0, bottom: 0 }}
                    dragElastic={{ top: 0.7, bottom: 0.08 }}
                    onDragStart={() => {
                      justDragged.current = true;
                    }}
                    onDragEnd={(_, info) => {
                      setTimeout(() => {
                        justDragged.current = false;
                      }, 150);
                      if (shouldDismissRecent(info.offset.y, info.velocity.y)) onClose(tab.id);
                    }}
                    initial={{ opacity: 0, y: 40, scale: 0.92 }}
                    animate={
                      closingAll
                        ? { opacity: 0, y: -420, scale: 0.9, transition: { duration: CARD_OUT_MS / 1000, ease: [0.23, 1, 0.32, 1], delay: Math.min(index, 5) * (CARD_STAGGER_MS / 1000) } }
                        : { opacity: 1, y: 0, scale: 1, transition: { ...SPRING.soft, delay: index * 0.04 } }
                    }
                    exit={{ opacity: 0, y: -420, transition: { duration: 0.22 } }}
                    style={{ touchAction: 'pan-x', pointerEvents: closingAll ? 'none' : undefined }}
                    className="relative h-[min(60dvh,460px)] w-[78vw] max-w-[320px] shrink-0 snap-center"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (!justDragged.current) onOpen(tab.id);
                      }}
                      aria-current={active ? 'true' : undefined}
                      aria-label={`${title}. ${preview ? preview.headline : 'Not run yet'}. Open`}
                      className={`flex h-full w-full flex-col rounded-3xl border-2 bg-surface p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        active ? 'border-pop-ink shadow-toon dark:border-black' : 'border-border-strong'
                      }`}
                    >
                      <span className="flex items-center gap-3 pr-11">
                        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-pop-ink text-pop-ink dark:border-black ${tileColour(tab.slug || tab.id)}`}>
                          <Glyph className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="line-clamp-2 block text-[15px] font-extrabold leading-tight text-text-primary">{title}</span>
                          <span className="block truncate text-[11.5px] font-semibold text-text-muted">{categoryFor(tab)}</span>
                        </span>
                      </span>

                      {/* The preview of what this app did: its answer, the settings behind it, the text or picture it made. */}
                      <span className="mt-4 flex min-h-0 flex-1 flex-col items-stretch justify-center gap-2.5 overflow-hidden rounded-2xl bg-canvas p-3.5">
                        {preview ? (
                          <>
                            {preview.image && (
                              <img src={preview.image} alt="" className="mx-auto min-h-0 max-h-[38%] w-auto max-w-full rounded-xl border-2 border-border-strong bg-surface object-contain p-1" />
                            )}
                            <span className="line-clamp-3 break-words text-center text-[15px] font-extrabold leading-snug text-text-primary">{preview.headline}</span>
                            {preview.details.length > 0 && (
                              <span className="flex flex-col gap-0.5 text-center text-[12px] font-semibold text-text-secondary">
                                {preview.details.map((line) => (
                                  <span key={line} className="truncate">{line}</span>
                                ))}
                              </span>
                            )}
                            {preview.text && (
                              <span className="line-clamp-4 break-words rounded-xl border-2 border-border-strong bg-surface px-3 py-2 font-mono text-[11.5px] leading-snug text-text-primary">{preview.text}</span>
                            )}
                          </>
                        ) : (
                          <>
                            <Glyph className="mx-auto h-16 w-16 text-text-muted opacity-30" aria-hidden="true" />
                            <span className="text-center text-[13px] font-semibold text-text-muted">Not run yet</span>
                          </>
                        )}
                      </span>

                      <span className="mt-3 text-center text-[12px] font-bold text-accent">{active ? 'You were here · tap to continue' : 'Tap to open'}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Close ${title}`}
                      onClick={() => onClose(tab.id)}
                      className="absolute right-1.5 top-1.5 flex h-11 w-11 items-center justify-center text-text-muted active:text-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-canvas">
                        <X className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </button>
                  </m.li>
                );
              })}
            </AnimatePresence>
          </ul>

          <div className="flex shrink-0 justify-center px-4 pb-3 pt-1">
            <button
              type="button"
              onClick={closeEverything}
              disabled={closingAll}
              className="flex min-h-12 items-center gap-2 rounded-full border-2 border-pop-ink bg-surface px-6 text-[14px] font-extrabold text-text-primary shadow-toon-sm active:translate-y-px disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Close all
            </button>
          </div>
        </>
      )}
    </section>
  );
}
