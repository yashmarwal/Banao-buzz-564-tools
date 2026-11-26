'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Home, Sparkles, LayoutGrid, Heart } from 'lucide-react';

type Where = 'home' | 'browse' | 'saved';

interface MobileDockProps {
  saved: boolean;
  onHome: () => void;
  onBrowse: () => void;
  onSaved: () => void;
}

/**
 * Phones only: a small floating dock on the home page. The place you are shows as a labelled pill, the others are
 * plain icons. It slips away while you read downward and near the end of the page (so it never sits on the footer),
 * and comes back the moment you scroll up.
 */
export function MobileDock({ saved, onHome, onBrowse, onSaved }: MobileDockProps) {
  const [shown, setShown] = useState(true);
  const [away, setAway] = useState(false); // scrolled past the top of the page

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const nearEnd = y + window.innerHeight > document.documentElement.scrollHeight - 120;
      setAway(y > 320);
      if (nearEnd) setShown(false);
      else if (Math.abs(y - last) > 6) setShown(y < last || y < 80);
      last = y;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); if (frame) cancelAnimationFrame(frame); };
  }, []);

  const here: Where = saved ? 'saved' : away ? 'browse' : 'home';
  const item = (id: Where, label: string, Icon: typeof Home, onClick: () => void) => {
    const active = here === id;
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        aria-current={active ? 'true' : undefined}
        className={`flex h-11 items-center justify-center gap-1.5 rounded-full text-[12.5px] font-extrabold transition-[background-color,padding] duration-200 ${active ? 'bg-pop-sun px-4 text-pop-ink' : 'w-11 text-text-secondary'}`}
      >
        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
        {active && <span>{label}</span>}
      </button>
    );
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className={`pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4 transition-transform duration-200 ease-out lg:hidden ${shown ? 'translate-y-0' : 'translate-y-[calc(100%+24px)]'}`}
      style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div className="pointer-events-auto flex items-center gap-1 rounded-full border-2 border-pop-ink bg-surface p-1 shadow-toon-sm dark:border-black">
        {item('home', 'Home', Home, onHome)}
        {item('browse', 'Browse', LayoutGrid, onBrowse)}
        {item('saved', 'Saved', Heart, onSaved)}
        <Link href="/studio" aria-label="Studio" className="flex h-11 w-11 items-center justify-center rounded-full text-text-secondary">
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        </Link>
      </div>
    </nav>
  );
}
