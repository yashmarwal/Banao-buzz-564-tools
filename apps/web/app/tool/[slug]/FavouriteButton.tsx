'use client';

import React, { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';

interface FavouriteButtonProps {
  toolId: string;
  toolTitle: string;
  /** Heart only, for tight headers (the phone Studio). Keeps a 44px touch target. */
  iconOnly?: boolean;
}

export function FavouriteButton({ toolId, toolTitle, iconOnly = false }: FavouriteButtonProps) {
  const [isFav, setIsFav] = useState(false);
  const [popped, setPopped] = useState(false); // only animate after the person's own tap, not on load

  useEffect(() => {
    try {
      const stored = localStorage.getItem('banao_favourites_v1') || localStorage.getItem('banao_favourites');
      if (stored) {
        const favs = JSON.parse(stored);
        setIsFav(Array.isArray(favs) && favs.includes(toolId));
      }
    } catch (e) {}
  }, [toolId]);

  const toggleFavourite = () => {
    setPopped(true);
    try {
      const stored = localStorage.getItem('banao_favourites_v1') || localStorage.getItem('banao_favourites');
      let favs: string[] = stored ? JSON.parse(stored) : [];
      if (!Array.isArray(favs)) favs = [];

      if (favs.includes(toolId)) {
        favs = favs.filter(id => id !== toolId);
        setIsFav(false);
      } else {
        favs.push(toolId);
        setIsFav(true);
      }
      localStorage.setItem('banao_favourites_v1', JSON.stringify(favs));
      window.dispatchEvent(new Event('banao-favourites-changed')); // lets the Studio rail refresh Pinned
    } catch (e) {}
  };

  return (
    <button
      onClick={toggleFavourite}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer shadow-sm ${iconOnly ? 'h-11 w-11' : 'px-3 py-1.5'} ${
        isFav
          ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400'
          : 'bg-surface border-border-subtle text-text-secondary hover:text-text-primary hover:border-border-strong'
      }`}
      title={isFav ? `Remove ${toolTitle} from favourites` : `Save ${toolTitle} to favourites`}
      aria-label={isFav ? `Remove ${toolTitle} from favourites` : `Save ${toolTitle} to favourites`}
    >
      <Heart key={String(isFav)} className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-[#6B7280]'} ${popped && isFav ? 'bump' : ''}`} />
      {!iconOnly && <span>{isFav ? 'Saved' : 'Save'}</span>}
    </button>
  );
}
