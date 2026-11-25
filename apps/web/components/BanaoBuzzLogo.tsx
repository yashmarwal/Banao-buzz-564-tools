import React from 'react';

interface BanaoBuzzLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
  isDark?: boolean;
}

/**
 * The Banao Buzz logo: a sunny tile with a bold B (purple counters) and a coral spark, next to the name set in the
 * site's display font. The picture is /brand/mark.svg (made by scripts/make-brand-assets.mjs from the masters in
 * public/brand); the words are real text so they stay sharp, translate and can be read out.
 */
export function BanaoBuzzLogo({
  size = 'md',
  showText = true,
  className = '',
  isDark = false
}: BanaoBuzzLogoProps) {
  const markSize = size === 'sm' ? 32 : size === 'lg' ? 56 : 42;
  const titleSize = size === 'sm' ? 'text-[14px]' : size === 'lg' ? 'text-2xl' : 'text-[17px]';
  const taglineSize = size === 'sm' ? 'text-[8px]' : 'text-[9px]';

  return (
    <div id="banao-buzz-mark" className={`group inline-flex select-none items-center gap-2 ${className}`}>
      {/* The words beside it name the logo, so the picture itself is decoration. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/mark.svg"
        alt=""
        width={markSize}
        height={markSize}
        draggable={false}
        className="shrink-0 transition-transform duration-200 group-hover:-rotate-3"
      />

      {showText && (
        <span className="hidden flex-col leading-none sm:flex">
          <span className={`whitespace-nowrap font-display font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-text-primary'} ${titleSize}`}>
            Banao <span className={isDark ? 'text-pop-lilac' : 'text-accent'}>Buzz</span>
          </span>
          <span className={`mt-1 hidden font-bold uppercase tracking-[0.16em] sm:block ${isDark ? 'text-white/50' : 'text-text-muted'} ${taglineSize}`}>
            tools, minus the upload
          </span>
        </span>
      )}
    </div>
  );
}
