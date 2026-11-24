'use client';

import React from 'react';

interface BanaoBuzzLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
  isDark?: boolean;
}

/**
 * LOGO PLACEHOLDER
 * ------------------------------------------------------------------
 * This is an intentional placeholder, not the final brand identity.
 * Replace the <span data-logo-mark> block below with the real logo
 * (SVG or image) when it is ready — the surrounding sizing, spacing
 * and wordmark layout can stay exactly as they are.
 */
export function BanaoBuzzLogo({
  size = 'md',
  showText = true,
  className = '',
  isDark = false
}: BanaoBuzzLogoProps) {
  const markSize = size === 'sm' ? 28 : size === 'lg' ? 44 : 36;
  const titleSize = size === 'sm' ? 'text-[13px]' : size === 'lg' ? 'text-xl' : 'text-[15px]';
  const taglineSize = size === 'sm' ? 'text-[8px]' : 'text-[9px]';

  return (
    <div
      id="banao-buzz-mark"
      data-logo-placeholder="true"
      className={`group inline-flex select-none items-center gap-2 ${className}`}
      title="Logo placeholder"
    >
      {/* REPLACE THIS BLOCK WITH THE FINAL LOGO */}
      <span
        className="relative flex shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-pop-ink bg-pop-sun text-pop-ink shadow-toon-sm transition-transform duration-200 group-hover:-rotate-3 dark:border-black"
        style={{ width: markSize, height: markSize }}
        aria-label="Logo placeholder"
      >
        <span className="font-display text-[10px] font-extrabold uppercase tracking-tight">
          Logo
        </span>
        <span
          className="absolute -right-1.5 -top-1.5 h-3 w-3 rounded-full border-2 border-pop-ink bg-pop-coral dark:border-black"
          aria-hidden="true"
        />
      </span>

      {showText && (
        <span className="hidden flex-col leading-none sm:flex">
          <span className={`whitespace-nowrap font-display font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-text-primary'} ${titleSize}`}>
            Banao Buzz
          </span>
          <span className={`mt-1 hidden font-bold uppercase tracking-[0.16em] sm:block ${isDark ? 'text-white/50' : 'text-text-muted'} ${taglineSize}`}>
            tools, minus the upload
          </span>
        </span>
      )}
    </div>
  );
}
