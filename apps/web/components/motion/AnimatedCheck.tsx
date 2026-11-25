import React from 'react';

/** A tick that draws itself in (see `.check-draw` in globals.css). For "Copied", "Saved", "Added". */
export function AnimatedCheck({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`check-draw ${className}`} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
