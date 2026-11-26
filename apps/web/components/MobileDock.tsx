'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Home, Sparkles, LayoutGrid, Heart, Users, Download, Gamepad2 } from 'lucide-react';
import { useInstallApp } from '@/hooks/useInstallApp';

type Where = 'home' | 'browse' | 'saved';

interface MobileDockProps {
  saved: boolean;
  onHome: () => void;
  onBrowse: () => void;
  onSaved: () => void;
}

const ITEM = 'flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[10.5px] font-extrabold leading-none';
const ICON = 'h-[22px] w-[22px] shrink-0';

/**
 * Phones only: the home page's floating dock. Home, Browse and Saved work on this page; Studio and Share & Play open
 * their pages; the last button offers to install the app, and once the app is installed it becomes Games and opens
 * the games directly. The dock slips away while the page is moving and comes back the moment it stops, and it stays
 * out of the way at the very end of the page so it never sits on the footer.
 */
export function MobileDock({ saved, onHome, onBrowse, onSaved }: MobileDockProps) {
  const { installed, install } = useInstallApp();
  const [shown, setShown] = useState(true);
  const [away, setAway] = useState(false); // scrolled past the top of the page
  const idle = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setAway(y > 320);
      if (Math.abs(y - last) > 2) {
        setShown(false);
        if (idle.current) clearTimeout(idle.current);
        idle.current = setTimeout(() => {
          const nearEnd = window.scrollY + window.innerHeight > document.documentElement.scrollHeight - 120;
          setShown(!nearEnd);
        }, 260);
      }
      last = y;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
      if (idle.current) clearTimeout(idle.current);
    };
  }, []);

  const here: Where = saved ? 'saved' : away ? 'browse' : 'home';
  const look = (active: boolean) => (active ? 'bg-pop-sun text-pop-ink' : 'text-text-secondary');
  const button = (id: Where, label: string, Icon: typeof Home, onClick: () => void) => (
    <button type="button" onClick={onClick} aria-current={here === id ? 'true' : undefined} className={`${ITEM} ${look(here === id)}`}>
      <Icon className={ICON} aria-hidden="true" />
      {label}
    </button>
  );

  return (
    <nav
      aria-label="Mobile navigation"
      className={`pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 transition-transform duration-200 ease-out lg:hidden ${shown ? 'translate-y-0' : 'translate-y-[calc(100%+24px)]'}`}
      style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div className="pointer-events-auto flex w-full max-w-md items-center gap-0.5 rounded-3xl border-2 border-pop-ink bg-surface p-1.5 shadow-toon-sm dark:border-black">
        {button('home', 'Home', Home, onHome)}
        {button('browse', 'Browse', LayoutGrid, onBrowse)}
        {button('saved', 'Saved', Heart, onSaved)}
        <Link href="/studio" className={`${ITEM} ${look(false)}`}>
          <Sparkles className={ICON} aria-hidden="true" />
          Studio
        </Link>
        <Link href="/share" aria-label="Share & Play" className={`${ITEM} ${look(false)}`}>
          <Users className={ICON} aria-hidden="true" />
          Share
        </Link>
        {installed ? (
          <Link href="/share/games" className={`${ITEM} ${look(false)}`}>
            <Gamepad2 className={ICON} aria-hidden="true" />
            Games
          </Link>
        ) : (
          <button type="button" onClick={install} aria-label="Install app" className={`${ITEM} ${look(false)}`}>
            <Download className={ICON} aria-hidden="true" />
            Install
          </button>
        )}
      </div>
    </nav>
  );
}
