'use client';

import React, { useCallback, useEffect, useState } from 'react';

/**
 * Cartoon avatars, drawn here (no picture is fetched from anywhere). A person's choice is kept on their own device
 * under one key; until they choose, everyone gets a friendly default picked from their account id.
 */

const INK = '#171326';
const CREAM = '#FFF8EC';
const S = { stroke: INK, strokeWidth: 2.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

interface Face { name: string; bg: string; art: React.ReactNode }

const eyes = (y = 34, gap = 7) => (
  <>
    <circle cx={32 - gap} cy={y} r="2.6" fill={INK} />
    <circle cx={32 + gap} cy={y} r="2.6" fill={INK} />
  </>
);

export const AVATARS: Face[] = [
  {
    name: 'Cat', bg: 'var(--pop-sun)',
    art: (<>
      <polygon points="14,28 18,9 31,20" fill={CREAM} {...S} /><polygon points="50,28 46,9 33,20" fill={CREAM} {...S} />
      <ellipse cx="32" cy="37" rx="19" ry="16" fill={CREAM} {...S} />{eyes(35)}
      <path d="M30 41 h4 l-2 2.6z" fill="#FF7A5C" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M32 43.6 v2 M27 46 q5 3.6 5-2.4 M37 46 q-5 3.6-5-2.4" fill="none" {...S} strokeWidth="1.8" />
      <path d="M10 38 h8 M10 43 l8-2 M54 38 h-8 M54 43 l-8-2" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
    </>)
  },
  {
    name: 'Bear', bg: 'var(--pop-coral)',
    art: (<>
      <circle cx="17" cy="20" r="7.5" fill="#C98B5B" {...S} /><circle cx="47" cy="20" r="7.5" fill="#C98B5B" {...S} />
      <circle cx="32" cy="36" r="19" fill="#D9A066" {...S} />
      <ellipse cx="32" cy="43" rx="9" ry="7" fill={CREAM} stroke={INK} strokeWidth="2" />{eyes(32, 8)}
      <ellipse cx="32" cy="40.5" rx="3.2" ry="2.3" fill={INK} /><path d="M32 43 v3 M28.5 47 q3.5 2.6 3.5-1 M35.5 47 q-3.5 2.6-3.5-1" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
    </>)
  },
  {
    name: 'Robot', bg: 'var(--pop-sky)',
    art: (<>
      <path d="M32 9 v8" fill="none" {...S} /><circle cx="32" cy="8" r="3.4" fill="#FF7A5C" {...S} strokeWidth="2" />
      <rect x="13" y="17" width="38" height="32" rx="9" fill="#E8EEF7" {...S} />
      <rect x="9" y="28" width="5" height="10" rx="2" fill="#B8C4D6" {...S} strokeWidth="2" /><rect x="50" y="28" width="5" height="10" rx="2" fill="#B8C4D6" {...S} strokeWidth="2" />
      <rect x="20" y="27" width="8" height="8" rx="2.5" fill={INK} /><rect x="36" y="27" width="8" height="8" rx="2.5" fill={INK} />
      <circle cx="24" cy="31" r="1.6" fill="#7BDFA8" /><circle cx="40" cy="31" r="1.6" fill="#7BDFA8" />
      <path d="M23 42 h18 M27 40 v4 M32 40 v4 M37 40 v4" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
    </>)
  },
  {
    name: 'Frog', bg: 'var(--pop-mint)',
    art: (<>
      <ellipse cx="32" cy="40" rx="21" ry="15" fill="#7BDFA8" {...S} />
      <circle cx="21" cy="24" r="9" fill={CREAM} {...S} /><circle cx="43" cy="24" r="9" fill={CREAM} {...S} />
      <circle cx="22" cy="25" r="3.6" fill={INK} /><circle cx="42" cy="25" r="3.6" fill={INK} />
      <path d="M20 43 q12 10 24 0" fill="none" {...S} /><circle cx="26" cy="38" r="1.2" fill={INK} /><circle cx="38" cy="38" r="1.2" fill={INK} />
    </>)
  },
  {
    name: 'Bunny', bg: 'var(--pop-pink)',
    art: (<>
      <ellipse cx="23" cy="15" rx="5.5" ry="13" fill={CREAM} {...S} /><ellipse cx="41" cy="15" rx="5.5" ry="13" fill={CREAM} {...S} />
      <ellipse cx="23" cy="16" rx="2.2" ry="8" fill="#FFB3C7" /><ellipse cx="41" cy="16" rx="2.2" ry="8" fill="#FFB3C7" />
      <circle cx="32" cy="39" r="17" fill={CREAM} {...S} />{eyes(37, 7)}
      <path d="M30 42.5 h4 l-2 2.4z" fill="#FF7A5C" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M32 45 v1.5 M28 47 q4 3 4-1.5 M36 47 q-4 3-4-1.5" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="22" cy="43" r="2.6" fill="#FFB3C7" /><circle cx="42" cy="43" r="2.6" fill="#FFB3C7" />
    </>)
  },
  {
    name: 'Owl', bg: 'var(--pop-lilac)',
    art: (<>
      <polygon points="15,24 17,9 28,18" fill="#C99A6B" {...S} /><polygon points="49,24 47,9 36,18" fill="#C99A6B" {...S} />
      <ellipse cx="32" cy="36" rx="20" ry="20" fill="#C99A6B" {...S} />
      <circle cx="23" cy="31" r="8.5" fill={CREAM} {...S} /><circle cx="41" cy="31" r="8.5" fill={CREAM} {...S} />
      <circle cx="24" cy="32" r="3.6" fill={INK} /><circle cx="40" cy="32" r="3.6" fill={INK} />
      <polygon points="28,38 36,38 32,46" fill="#FFC93C" {...S} strokeWidth="2" />
    </>)
  },
  {
    name: 'Fox', bg: '#FFE0D6',
    art: (<>
      <polygon points="12,10 28,22 14,36" fill="#F28C38" {...S} /><polygon points="52,10 36,22 50,36" fill="#F28C38" {...S} />
      <path d="M14 26 Q32 18 50 26 L46 46 Q32 58 18 46 Z" fill="#F28C38" {...S} />
      <path d="M18 40 Q32 34 46 40 Q32 56 18 40 Z" fill={CREAM} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      {eyes(33, 8)}<ellipse cx="32" cy="45" rx="3" ry="2.3" fill={INK} />
    </>)
  },
  {
    name: 'Ghost', bg: '#D9EEFF',
    art: (<>
      <path d="M14 54 V30 a18 18 0 0 1 36 0 V54 l-6-5 -6 5 -6-5 -6 5 -6-5z" fill="#FFFFFF" {...S} />
      <ellipse cx="25" cy="31" rx="2.8" ry="3.6" fill={INK} /><ellipse cx="39" cy="31" rx="2.8" ry="3.6" fill={INK} />
      <ellipse cx="32" cy="40" rx="3.4" ry="4.2" fill={INK} /><circle cx="20" cy="38" r="2.6" fill="#FFB3C7" /><circle cx="44" cy="38" r="2.6" fill="#FFB3C7" />
    </>)
  }
];

/** A friendly default for everyone who has not chosen: the same one every time for the same account. */
export function defaultAvatarIndex(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % AVATARS.length;
}

export const AVATAR_KEY = 'banao_avatar_v1';
const CHANGED = 'banao:avatar';

function readChoice(id: string): number | null {
  try {
    const v = JSON.parse(localStorage.getItem(AVATAR_KEY) || 'null');
    if (v && v.id === id && Number.isInteger(v.n) && v.n >= 0 && v.n < AVATARS.length) return v.n;
  } catch { /* storage blocked or unreadable: use the default */ }
  return null;
}

/** The avatar for this account, and a way to change it (kept on this device, shared by every place that shows it). */
export function useAvatarChoice(id: string | undefined): [number, (n: number) => void] {
  const fallback = defaultAvatarIndex(id || 'guest');
  const [n, setN] = useState(fallback);
  useEffect(() => {
    if (!id) return undefined;
    const sync = () => setN(readChoice(id) ?? defaultAvatarIndex(id));
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener(CHANGED, sync);
    return () => { window.removeEventListener('storage', sync); window.removeEventListener(CHANGED, sync); };
  }, [id]);
  const choose = useCallback((next: number) => {
    if (!id || next < 0 || next >= AVATARS.length) return;
    try { localStorage.setItem(AVATAR_KEY, JSON.stringify({ id, n: next })); } catch { /* storage blocked: it just will not be remembered */ }
    window.dispatchEvent(new Event(CHANGED));
  }, [id]);
  return [n, choose];
}

/** One avatar, round-cornered square, any size. Decorative: put the name next to it. */
export function Avatar({ index, size = 40, className = '' }: { index: number; size?: number; className?: string }) {
  const face = AVATARS[index] ?? AVATARS[0];
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="16" style={{ fill: face.bg }} />
      {face.art}
    </svg>
  );
}
