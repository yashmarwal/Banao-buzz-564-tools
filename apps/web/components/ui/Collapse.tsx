import React from 'react';

/**
 * Opens and closes smoothly, to the height of its content (see `.collapse-grid` in globals.css). The content stays in
 * the page when closed, so it is still there for search engines, but it cannot be focused or read out until opened.
 */
export function Collapse({ open, children, className = '' }: { open: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div className={`collapse-grid ${className}`} data-open={open} aria-hidden={!open} inert={!open}>
      <div>{children}</div>
    </div>
  );
}
