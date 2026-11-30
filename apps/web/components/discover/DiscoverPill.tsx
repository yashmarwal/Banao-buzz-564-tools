import Link from 'next/link';
import { ArrowRight, Star, Telescope } from 'lucide-react';

/**
 * The pill under "Buzz Studio" on the home page, pointing at the daily open-source report. Its striped strip scrolls
 * example repo names on its own, like a marquee (styles: app/globals.css, .odp-*). The names are examples, not today's
 * report.
 */
const EXAMPLE_NAMES = ['freeCodeCamp', 'transformers', 'langflow', 'godot', 'hyperframes'];

export function DiscoverPill() {
  // written twice, so the strip can scroll by half its width and join the copies with no jump
  const loop = [...EXAMPLE_NAMES, ...EXAMPLE_NAMES];
  return (
    <Link
      href="/discover"
      aria-label="Open-source picks, daily"
      className="toon mt-3 flex items-center gap-3 rounded-2xl bg-[#CFF5E4] px-3 py-2 text-pop-ink transition-transform hover:-translate-y-0.5 sm:py-2.5"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-pop-ink bg-surface">
        <Telescope className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block whitespace-nowrap font-display text-[13px] font-extrabold leading-tight">Open-source picks</span>
        <span className="hidden text-[11px] font-bold leading-snug text-[#2F4A40] sm:block">Five useful GitHub projects, updated every morning.</span>
      </span>
      <span className="odp-marquee" aria-hidden="true">
        <span className="odp-track">
          {loop.map((name, i) => (
            <span key={`${name}-${i}`} className="odp-chip">
              {name}
              <Star className="odp-star h-3 w-3" fill="currentColor" strokeWidth={1.5} />
            </span>
          ))}
        </span>
      </span>
      <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2.6} aria-hidden="true" />
    </Link>
  );
}
