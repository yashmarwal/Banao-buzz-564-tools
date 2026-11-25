'use client';

import React, { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Collapse } from './Collapse';

interface DisclosureProps {
  /** The always-visible heading line. */
  summary: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
  summaryClassName?: string;
  /** Keep the chevron the layout already has (when the summary draws its own). */
  hideChevron?: boolean;
}

/**
 * A heading that opens and closes its content with a smooth slide: the animated replacement for <details>.
 * A real button (keyboard, screen-reader and touch friendly), with the content kept in the page when closed.
 */
export function Disclosure({ summary, children, defaultOpen = false, className = '', summaryClassName = '', hideChevron = false }: DisclosureProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div className={className} data-open={open}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full cursor-pointer items-center gap-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${summaryClassName}`}
      >
        <span className="min-w-0 flex-1">{summary}</span>
        {!hideChevron && <ChevronDown className={`h-4 w-4 shrink-0 text-text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />}
      </button>
      <div id={panelId} role="region">
        <Collapse open={open}>{children}</Collapse>
      </div>
    </div>
  );
}
