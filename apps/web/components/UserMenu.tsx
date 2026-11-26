'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Palette, UserRound } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Avatar, AVATARS, useAvatarChoice } from '@/components/Avatar';

const ITEM = 'flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-[13.5px] font-bold text-text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent';

/**
 * The signed-in person in the header: their avatar, which opens a small menu (account, change avatar, sign out). It
 * replaces the two small icons that used to sit there, so signed in looks as deliberate as signed out.
 */
export function UserMenu() {
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [avatar] = useAvatarChoice(user?.id);

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e: PointerEvent) => { if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); buttonRef.current?.focus(); } };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onPointer); document.removeEventListener('keydown', onKey); };
  }, [open]);

  if (!user) return null;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Your account menu, ${user.displayName}`}
        className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border-2 border-pop-ink bg-surface shadow-toon-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-black"
      >
        <Avatar index={avatar} size={36} />
      </button>

      {open && (
        <div role="menu" aria-label="Your account" className="toon absolute right-0 top-[calc(100%+8px)] z-50 w-[min(18rem,calc(100vw-2rem))] rounded-2xl bg-surface p-2">
          <div className="flex items-center gap-3 px-3 py-2.5">
            <Avatar index={avatar} size={44} className="shrink-0" />
            <div className="min-w-0">
              <p className="truncate text-[14px] font-extrabold text-text-primary">{user.displayName}</p>
              <p className="truncate text-[12px] text-text-muted">{user.email}</p>
            </div>
          </div>
          <div className="my-1 border-t border-border-subtle" />
          <Link role="menuitem" href="/account" className={ITEM}><UserRound className="h-4 w-4 text-text-muted" aria-hidden="true" /> Your account</Link>
          <Link role="menuitem" href="/account#avatar" className={ITEM}><Palette className="h-4 w-4 text-text-muted" aria-hidden="true" /> Change avatar <span className="ml-auto text-[11px] font-semibold text-text-muted">{AVATARS[avatar].name}</span></Link>
          <button role="menuitem" type="button" onClick={() => { setOpen(false); void signOut(); }} className={`${ITEM} text-red-600 dark:text-red-400`}><LogOut className="h-4 w-4" aria-hidden="true" /> Sign out</button>
        </div>
      )}
    </div>
  );
}
