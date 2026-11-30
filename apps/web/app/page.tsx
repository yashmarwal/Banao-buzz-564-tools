'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { m, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Search, ShieldCheck, Zap, ArrowRight, Sparkles, ChevronDown, X,
  FileText, Image as ImageIcon, Calculator, ArrowLeftRight, Briefcase,
  LayoutGrid, Lock, WifiOff, Terminal, Type,
  ArrowUpRight, TrendingUp, Check, Pause, Play
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { MobileDock } from '@/components/MobileDock';
import { PillMarquee } from '@/components/PillMarquee';
import { Reveal } from '@/components/motion/Reveal';
import { ToolCard, CATEGORY_TILE } from '@/components/ToolCard';
import { getToolGlyph } from '@/components/ToolGlyph';
import { RequestToolModal } from '@/components/RequestToolModal';
import { DiscoverPill } from '@/components/discover/DiscoverPill';
import {
  READY_TOOLS,
  ACTIVE_USER_CATEGORIES,
  MOST_SEARCHED_SLUGS,
  searchToolsSmart,
  getUserCategoryForTool,
  UserCategoryId
} from '@banao/tool-registry';
import { ToolItem } from '@banao/shared-types';
import { absoluteUrl, SITE_NAME, SITE_TAGLINE } from '@/lib/site';
import { EASE_OUT } from '@/lib/motion';

const SITE_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': absoluteUrl('/#website'), url: absoluteUrl('/'), name: SITE_NAME, description: `${SITE_NAME}: ${SITE_TAGLINE}`, inLanguage: 'en', publisher: { '@id': absoluteUrl('/#organization') } },
    { '@type': 'Organization', '@id': absoluteUrl('/#organization'), name: SITE_NAME, url: absoluteUrl('/'), logo: absoluteUrl('/icon-512.png') }
  ]
};

const CATEGORY_ICONS: Record<UserCategoryId, React.ComponentType<{ className?: string }>> = {
  pdf: FileText,
  image: ImageIcon,
  text: Type,
  developer: Terminal,
  calculator: Calculator,
  converter: ArrowLeftRight,
  business: Briefcase,
  everyday: Sparkles
};

/* Editorial shelves. Existence is asserted by the browser-contract suite. */
const POPULAR_SLUGS = [
  'pdf-merger',
  'image-compressor',
  'word-character-counter',
  'qr-code-generator',
  'json-formatter-validator-tree-viewer',
  'pdf-to-jpg-converter',
  'percentage-calculator',
  'strong-password-generator',
  'bmi-calculator',
  'youtube-thumbnail-downloader',
  'images-png-heic-to-pdf-converter',
  'tip-bill-splitter-calculator'
];

const NEW_SLUGS = [
  'webp-to-jpg-png-svg-converter',
  'heic-to-jpg-png-converter',
  'subtitle-time-shifter-converter',
  'json-schema-validator-generator',
  'curl-to-code-converter',
  'splitwise-style-group-expense-splitter',
  'utm-campaign-url-builder-batch-tagger',
  'sleep-cycle-bedtime-wake-time-planner'
];

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'popular', label: 'Most searched' },
  { id: 'picks', label: 'Quick wins' },
  { id: 'saved', label: 'Saved' }
] as const;

type TabId = typeof TABS[number]['id'];

const DEMAND_RANK = new Map(MOST_SEARCHED_SLUGS.map((slug, index) => [slug, index]));

/** Short, human labels for the hero's popular shortcuts. */
const SHORT_LABELS: Record<string, string> = {
  'pdf-merger': 'Merge PDF',
  'image-compressor': 'Compress image',
  'word-character-counter': 'Word counter',
  'qr-code-generator': 'QR codes'
};

// Good things about the site, shown as pills after the most used tools. Every one opens a real page.
const FEATURE_PILLS = [
  { href: '/legal/data-guarantee', label: 'No uploads' },
  { href: '/offline', label: 'Works offline' },
  { href: '/studio', label: 'Chain tools in Studio' },
  { href: '/share/trips', label: 'Plan a trip together' },
  { href: '/share/games', label: 'Play with friends' },
  { href: '/share/polls', label: 'Polls & forms' },
  { href: '/share/landing', label: 'Make a web page' }
];

const EASE = EASE_OUT;
const TOOLS_PER_PAGE = 10;
// The most-searched list: 8 at a time, the next 8 every 5 seconds.
const SHELF_SIZE = 8;
const SHELF_MS = 5000;

function sortByDemand(a: ToolItem, b: ToolItem): number {
  const ra = DEMAND_RANK.get(a.slug);
  const rb = DEMAND_RANK.get(b.slug);
  if (ra !== undefined && rb !== undefined) return ra - rb;
  if (ra !== undefined) return -1;
  if (rb !== undefined) return 1;
  return a.title.localeCompare(b.title);
}

function AnimatedNumber({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 800;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setDisplay(Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span className="tabular-nums">
      {display}
      {suffix}
    </span>
  );
}

export default function HomePage() {
  const shouldReduceMotion = useReducedMotion();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<TabId>('all');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [searchFocused, setSearchFocused] = useState(false);
  // The full list is long, so it opens 10 at a time. Changing the search, group or tab starts again from the first 10.
  const [visibleCount, setVisibleCount] = useState(TOOLS_PER_PAGE);
  const [shelfPage, setShelfPage] = useState(0);
  const [shelfPaused, setShelfPaused] = useState(false); // by the Pause button
  const [shelfHeld, setShelfHeld] = useState(false); // while the list is pointed at or has focus

  const directoryRef = useRef<HTMLDivElement>(null);
  const heroSearchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const cat = params.get('category');
      if (cat) setSelectedCategory(cat);
    } catch { }
  }, []);

  useEffect(() => {
    try {
      const storedFavs = localStorage.getItem('banao_favourites_v1');
      if (storedFavs) {
        const parsed = JSON.parse(storedFavs);
        if (Array.isArray(parsed)) setFavorites(parsed);
      }
    } catch { }
  }, []);

  const toggleFavorite = (toolId: string) => {
    setFavorites(prev => {
      const next = prev.includes(toolId) ? prev.filter(id => id !== toolId) : [...prev, toolId];
      try {
        localStorage.setItem('banao_favourites_v1', JSON.stringify(next));
      } catch { }
      return next;
    });
  };

  const instantResults = useMemo(() => {
    const q = searchQuery.trim();
    if (q.length < 2) return [];
    return searchToolsSmart(q, undefined, 6).map(result => result.tool);
  }, [searchQuery]);

  const displayedTools = useMemo(() => {
    let pool = READY_TOOLS;

    if (activeTab === 'popular') {
      pool = pool.filter(t => POPULAR_SLUGS.includes(t.slug));
    } else if (activeTab === 'picks') {
      pool = pool.filter(t => NEW_SLUGS.includes(t.slug));
    } else if (activeTab === 'saved') {
      pool = pool.filter(t => favorites.includes(t.id) || favorites.includes(t.slug));
    }

    if (searchQuery.trim()) {
      const matched = searchToolsSmart(
        searchQuery,
        selectedCategory === 'all' ? undefined : selectedCategory,
        200
      );
      return matched.map(m => m.tool).filter(t => pool.some(p => p.slug === t.slug));
    }

    if (selectedCategory !== 'all') {
      pool = pool.filter(t => getUserCategoryForTool(t) === selectedCategory);
    }

    return [...pool].sort(sortByDemand);
  }, [searchQuery, selectedCategory, activeTab, favorites]);

  useEffect(() => { setVisibleCount(TOOLS_PER_PAGE); }, [searchQuery, selectedCategory, activeTab]);
  const visibleTools = useMemo(() => displayedTools.slice(0, visibleCount), [displayedTools, visibleCount]);
  const hiddenCount = displayedTools.length - visibleTools.length;

  const demandTools = useMemo(
    () => MOST_SEARCHED_SLUGS
      .map((slug) => READY_TOOLS.find((t) => t.slug === slug))
      .filter(Boolean) as ToolItem[],
    []
  );
  const shelfPages = Math.max(1, Math.ceil(demandTools.length / SHELF_SIZE));
  // The reduced-motion setting is only known in the browser. Text and buttons that depend on it wait until the page has
  // loaded, so the first thing the browser draws is exactly what the server sent (otherwise React redoes the section).
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { setHydrated(true); }, []);
  const calmShelf = hydrated && Boolean(shouldReduceMotion);
  const shelfRotating = !calmShelf && !shelfPaused && shelfPages > 1;
  useEffect(() => {
    if (!shelfRotating || shelfHeld) return undefined;
    const id = setInterval(() => { if (!document.hidden) setShelfPage((p) => (p + 1) % shelfPages); }, SHELF_MS);
    return () => clearInterval(id);
  }, [shelfRotating, shelfHeld, shelfPages]);
  const shelfStart = shelfPage * SHELF_SIZE;
  const shelfVisible = demandTools.slice(shelfStart, shelfStart + SHELF_SIZE);

  const shelfTools = useMemo(
    () => POPULAR_SLUGS
      .map(slug => READY_TOOLS.find(t => t.slug === slug))
      .filter(Boolean) as ToolItem[],
    []
  );

  const activeCategory = ACTIVE_USER_CATEGORIES.find(c => c.id === selectedCategory);

  const scrollToDirectory = () => {
    directoryRef.current?.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const openCategory = (categoryId: string) => {
    setSelectedCategory(categoryId);
    if (activeTab === 'saved' || activeTab === 'popular' || activeTab === 'picks') setActiveTab('all');
    scrollToDirectory();
  };

  const submitHeroSearch = () => {
    setSearchFocused(false);
    scrollToDirectory();
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setActiveTab('all');
  };

  const reveal = (delay = 0) => ({
    initial: shouldReduceMotion ? false : { opacity: 0, y: 18 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-70px' },
    transition: { duration: 0.5, delay, ease: EASE }
  });

  const faqs = [
    {
      q: 'Is Banao Buzz really free?',
      a: 'Yes. Every tool is free with no paid tier, no trial, and no card. Outputs are watermark-free for personal and commercial work.'
    },
    {
      q: 'Do I need an account?',
      a: 'Yes, a free account. Sign in with Google, or create one with an email and password, to run any tool. No card, no trial, no limits. Browsing every tool page needs no account.'
    },
    {
      q: 'Where do my files go?',
      a: 'Nowhere. Files and inputs are processed in your browser memory and are not uploaded. Refreshing the tab clears the working data.'
    },
    {
      q: 'Does it work on mobile and offline?',
      a: 'Yes. Banao Buzz is a Progressive Web App that adapts to phones, tablets and desktops. Once a tool is loaded, most keep working without a connection.'
    },
    {
      q: 'Can I rely on the calculations?',
      a: 'Calculators use published formulas and are covered by known-answer tests — for example, a $300,000 loan at 6.5% over 30 years returns $1,896.20 per month.'
    }
  ];

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-text-primary">
      {/* Facts about the site for search engines: its name, address and logo. Nothing here that is not on the site. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_LD) }} />
      <Navbar />

      <main className="flex-1">
        {/* ---------------- Hero ---------------- */}
        <section className="relative overflow-x-clip bg-[#FFF1D0] text-pop-ink dark:bg-[#171326]">
          <div className="hero-grid absolute inset-0" aria-hidden="true" />
          <div className="hero-glow absolute inset-0 opacity-90" aria-hidden="true" />
          <div
            className="absolute -left-24 top-24 h-72 w-72 rounded-full bg-accent/30 blur-[120px] motion-safe:animate-aurora"
            aria-hidden="true"
          />

          <div className="container-page relative grid gap-10 py-7 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:py-20">
            <div className="min-w-0">
              <m.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE }}
                className="sticker bg-surface text-[10.5px] uppercase tracking-[0.1em] text-text-primary"
              >
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-70 motion-safe:animate-ping" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                </span>
                {READY_TOOLS.length} tools · runs on your device
              </m.div>

              <m.h1
                initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.05, ease: EASE }}
                className="mt-5 max-w-[20ch] font-display text-[38px] font-extrabold leading-[0.98] tracking-[-0.03em] text-text-primary sm:text-5xl lg:text-[62px]"
              >
                Everyday tools,
                <span className="block text-accent dark:text-pop-lilac">
                  <span className="squiggle-underline">no upload.</span>
                </span>
              </m.h1>

              <m.p
                initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.12, ease: EASE }}
                className="mt-10 max-w-lg text-[14.5px] font-semibold leading-relaxed text-text-secondary sm:text-base"
              >
                Merge PDFs, convert pages to images, compress photos, run the numbers.
                Free forever, no watermarks, nothing leaves your browser.
              </m.p>

              {/* Hero search */}
              {/* The list stays open while focus is anywhere inside this box: the search field, the list, or its scrollbar. */}
              <div
                className="relative mt-7 max-w-xl"
                onFocus={() => setSearchFocused(true)}
                onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setTimeout(() => setSearchFocused(false), 120); }}
              >
                <div className="toon flex items-center gap-2 rounded-2xl bg-surface p-1.5">
                  <Search className="ml-2.5 h-[18px] w-[18px] shrink-0 text-accent" />
                  <input
                    ref={heroSearchRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') submitHeroSearch();
                      if (e.key === 'Escape') setSearchQuery('');
                    }}
                    placeholder={`Search ${READY_TOOLS.length} tools`}
                    className="h-11 min-w-0 flex-1 bg-transparent text-[15px] font-semibold text-text-primary placeholder:font-normal placeholder:text-text-muted focus:outline-none"
                    aria-label="Search tools"
                    autoComplete="off"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => { setSearchQuery(''); heroSearchRef.current?.focus(); }}
                      className="rounded-lg p-2 text-text-muted transition-colors hover:text-text-primary"
                      aria-label="Clear search"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : (
                    <kbd className="mr-1 hidden rounded-md border-2 border-pop-ink bg-canvas px-2 py-1 font-mono text-[10px] font-bold text-text-muted dark:border-black sm:block">
                      ⌘K
                    </kbd>
                  )}
                  <button
                    type="button"
                    onClick={submitHeroSearch}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border-2 border-pop-ink bg-accent px-3 font-display text-[13px] font-extrabold text-white transition-colors hover:bg-accent-hover dark:border-black sm:px-4"
                    aria-label="Search tools"
                  >
                    <span className="hidden sm:inline">Search</span>
                    <ArrowRight className="h-4 w-4 sm:hidden" />
                  </button>
                </div>

                <AnimatePresence>
                  {searchFocused && instantResults.length > 0 && (
                    <m.div
                      initial={{ opacity: 0, y: -6, scale: 0.99 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.99 }}
                      transition={{ duration: 0.18, ease: EASE }}
                      // Scrolls inside itself when the list is long. It can take focus (tabIndex -1), so pressing on its scrollbar
                      // moves focus into the box instead of out of it, and the list does not close before it can be scrolled.
                      tabIndex={-1}
                      role="region"
                      aria-label="Search suggestions"
                      className="toon absolute inset-x-0 top-[calc(100%+8px)] z-30 max-h-[min(22rem,55vh)] overflow-y-auto overscroll-contain rounded-2xl bg-surface focus:outline-none"
                    >
                      {instantResults.map(tool => {
                        const Icon = getToolGlyph(tool);
                        return (
                          <Link
                            key={tool.id}
                            href={`/tool/${tool.slug}`}
                            className="flex items-center gap-3 border-b border-border-subtle px-4 py-2.5 last:border-b-0 hover:bg-canvas"
                          >
                            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-canvas text-text-secondary">
                              <Icon className="h-3.5 w-3.5" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] font-medium text-text-primary">{tool.title}</span>
                              <span className="block truncate text-[11px] text-text-muted">{tool.description}</span>
                            </span>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-text-muted" />
                          </Link>
                        );
                      })}
                      <button
                        type="button"
                        onMouseDown={submitHeroSearch}
                        className="sticky bottom-0 flex w-full items-center justify-between border-t border-border-subtle bg-canvas px-4 py-2.5 text-[12px] font-semibold text-accent"
                      >
                        See all results
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>

              <PillMarquee
                label="Explore"
                pills={[
                  ...shelfTools.slice(0, 4).map((tool) => ({ href: `/tool/${tool.slug}`, label: SHORT_LABELS[tool.slug] || tool.title })),
                  ...FEATURE_PILLS
                ]}
              />
              <Link
                href="/studio"
                className="toon mt-3 flex items-center gap-3 rounded-2xl bg-pop-lilac px-3 py-2 sm:mt-5 sm:py-2.5 text-pop-ink transition-transform hover:-translate-y-0.5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-pop-ink bg-surface">
                  <Sparkles className="h-4 w-4" strokeWidth={2.5} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[13px] font-extrabold leading-tight">
                    Buzz Studio — chain the tools
                  </span>
                  <span className="hidden text-[11px] font-bold leading-snug text-[#3B2F5C] sm:block">
                    One brief runs quote → invoice → receipt. Or plan and split with friends.
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2.6} />
              </Link>
              <DiscoverPill />

            </div>

            {/* Desktop product preview */}
            <m.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
              className="relative hidden lg:block"
            >
              <div className="absolute -inset-10 rounded-[36px] bg-accent/20 blur-3xl" aria-hidden="true" />

              <div className="toon relative rounded-3xl bg-surface p-3">
                <div className="overflow-hidden rounded-2xl border-2 border-pop-ink bg-surface dark:border-black">
                  <div className="flex items-center gap-2 border-b border-border-subtle px-4 py-2.5">
                    <span className="h-2 w-2 rounded-full bg-border-strong" />
                    <span className="h-2 w-2 rounded-full bg-border-strong" />
                    <span className="h-2 w-2 rounded-full bg-border-strong" />
                    <span className="mx-auto rounded-md border border-border-subtle bg-canvas px-2.5 py-0.5 text-[10px] text-text-muted">
                      banao-buzz.com/tool/pdf-merger
                    </span>
                  </div>

                  <div className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
                          <FileText className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-[13px] font-semibold text-text-primary">PDF Merger</p>
                          <p className="text-[10px] text-text-muted">Drag to reorder · local processing</p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-400">
                        <Lock className="h-3 w-3" /> On device
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      {[
                        { name: 'contract-signed.pdf', pages: 'Page 1–6' },
                        { name: 'appendix.pdf', pages: 'Page 1–3' },
                        { name: 'invoice-0042.pdf', pages: 'Page 1' }
                      ].map((file, i) => (
                        <m.div
                          key={file.name}
                          initial={shouldReduceMotion ? false : { opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.5 + i * 0.12, duration: 0.4, ease: EASE }}
                          className="flex items-center gap-2.5 rounded-lg border border-border-subtle bg-canvas px-2.5 py-2"
                        >
                          <span className="flex h-6 w-6 items-center justify-center rounded bg-surface text-text-muted ring-1 ring-border-subtle">
                            <FileText className="h-3 w-3" />
                          </span>
                          <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-text-primary">{file.name}</span>
                          <span className="text-[10px] text-text-muted">{file.pages}</span>
                        </m.div>
                      ))}
                    </div>

                    <div className="mt-3 flex items-center justify-between rounded-lg border border-border-subtle bg-canvas px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 text-[10px] text-text-secondary">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                        Files stay in browser memory
                      </span>
                      <span className="rounded-md bg-accent px-2.5 py-1 text-[10px] font-semibold text-white">Merge</span>
                    </div>
                  </div>
                </div>
              </div>


            </m.div>
          </div>

          {/* Trust strip */}
          <div className="relative border-t-2 border-[#171326]/20 dark:border-black">
            <div className="container-page grid grid-cols-2 gap-y-3 py-4 text-[11.5px] font-bold text-text-secondary sm:grid-cols-4">
              {[
                { icon: Lock, label: 'Zero uploads' },
                { icon: WifiOff, label: 'Works offline' },
                { icon: ShieldCheck, label: 'Free account, free forever' },
                { icon: Check, label: 'No watermarks' }
              ].map(item => (
                <span key={item.label} className="inline-flex items-center gap-2">
                  <item.icon className="h-4 w-4 text-pop-mint" strokeWidth={2.5} />
                  {item.label}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- Stats ---------------- */}
<Reveal>
        <section className="border-b-2 border-pop-ink bg-surface dark:border-black">
          <div className="stagger-in container-page grid grid-cols-2 gap-3 py-6 sm:gap-4 md:grid-cols-4">
            {[
              { value: READY_TOOLS.length, label: 'Ready tools', tile: 'bg-[#FFF0BF]' },
              { value: ACTIVE_USER_CATEGORIES.length, label: 'Categories', tile: 'bg-[#D9EEFF]' },
              { value: 0, label: 'Files uploaded', tile: 'bg-[#D6F7E7]' },
              { value: 100, suffix: '%', label: 'Free forever', tile: 'bg-[#FFE1EC]' }
            ].map(stat => (
              <div
                key={stat.label}
                className={`rounded-2xl border-2 border-pop-ink px-4 py-4 shadow-toon-sm dark:border-black ${stat.tile}`}
              >
                <p className="font-display text-2xl font-extrabold tracking-tight text-pop-ink sm:text-3xl">
                  <AnimatedNumber value={stat.value} suffix={stat.suffix || ''} />
                </p>
                <p className="mt-0.5 text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-[#3A3140]">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>
        </Reveal>

        {/* ---------------- Most searched shelf ---------------- */}
<Reveal>
        <section className="container-page pt-12 lg:pt-16">
          <m.div {...reveal()} className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5" /> Most searched
              </p>
              <h2 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-[28px]">
                Start with what people look for most
              </h2>
            </div>
            <p className="text-[12px] text-text-muted">Ordered by public search demand</p>
          </m.div>

          <div
            className="toon mt-5 overflow-hidden rounded-2xl bg-surface"
            onPointerEnter={() => setShelfHeld(true)}
            onPointerLeave={() => setShelfHeld(false)}
            onFocusCapture={() => setShelfHeld(true)}
            onBlurCapture={() => setShelfHeld(false)}
          >
            {/* minmax(0, 1fr): a column may be narrower than its text, so a long description ends in "…" instead of running off the card */}
            <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[repeat(2,minmax(0,1fr))]">
              {shelfVisible.map((tool, index) => {
                const Icon = getToolGlyph(tool);
                return (
                  <m.div
                    key={tool.id}
                    className="min-w-0"
                    initial={shouldReduceMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3, delay: index * 0.025, ease: EASE }}
                  >
                    <Link
                      href={`/tool/${tool.slug}`}
                      className={`group flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-canvas sm:px-5 ${
                        index < 6 ? 'md:border-b md:border-border-subtle' : ''
                      } ${index % 2 === 0 ? 'md:border-r md:border-border-subtle' : ''} ${
                        index !== shelfVisible.length - 1 ? 'border-b border-border-subtle md:border-b-0' : ''
                      }`}
                    >
                      <span className="w-6 shrink-0 font-mono text-[11px] tabular-nums text-text-muted">
                        {String(shelfStart + index + 1).padStart(2, '0')}
                      </span>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-text-secondary transition-colors group-hover:border-accent group-hover:bg-accent-light group-hover:text-accent">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-semibold text-text-primary group-hover:text-accent">
                          {tool.title}
                        </span>
                        <span className="block truncate text-[11.5px] text-text-muted">{tool.description}</span>
                      </span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
                    </Link>
                  </m.div>
                );
              })}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] font-semibold text-text-muted">
              Showing {shelfStart + 1}–{shelfStart + shelfVisible.length} of {demandTools.length}
              {shelfRotating ? ' · changes every 5 seconds' : ''}
            </p>
            <div className="flex items-center gap-2">
              {!calmShelf && shelfPages > 1 && (
                <button
                  type="button"
                  onClick={() => setShelfPaused((v) => !v)}
                  aria-label={shelfPaused ? 'Resume the changing list' : 'Pause the changing list'}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-pop-ink bg-surface px-3.5 text-[12.5px] font-extrabold text-text-primary dark:border-black"
                >
                  {shelfPaused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
                  {shelfPaused ? 'Resume' : 'Pause'}
                </button>
              )}
              {shelfPages > 1 && (
                <button
                  type="button"
                  onClick={() => setShelfPage((p) => (p + 1) % shelfPages)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-pop-ink bg-pop-sun px-3.5 text-[12.5px] font-extrabold text-pop-ink dark:border-black"
                >
                  Next 8 <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </section>
        </Reveal>

        {/* ---------------- Categories ---------------- */}
<Reveal>
        <section className="container-page pt-12 lg:pt-16">
          <m.div {...reveal()} className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Browse</p>
              <h2 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-[28px]">
                Eight groups, nothing buried
              </h2>
            </div>
            <button
              onClick={() => openCategory('all')}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-accent hover:underline"
            >
              Browse all tools <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </m.div>

          <div className="stagger-in mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {ACTIVE_USER_CATEGORIES.map((cat, index) => {
              const Icon = CATEGORY_ICONS[cat.id] || Zap;
              return (
                <m.button
                  key={cat.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.4, delay: index * 0.035, ease: EASE }}
                  onClick={() => openCategory(cat.id)}
                  className="toon toon-press group relative flex flex-col items-start rounded-2xl bg-surface p-4 text-left"
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border-2 border-pop-ink text-pop-ink dark:border-black ${CATEGORY_TILE[cat.id] || 'bg-canvas'}`}
                  >
                    <Icon className="h-[19px] w-[19px]" />
                  </span>
                  <span className="mt-3 font-display text-[14.5px] font-extrabold text-text-primary">{cat.name}</span>
                  <span className="mt-1 line-clamp-2 text-[11.5px] font-medium leading-relaxed text-text-secondary">
                    {cat.description}
                  </span>
                  <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-extrabold text-accent">
                    {cat.toolCount} tools <ArrowRight className="h-3 w-3" />
                  </span>
                </m.button>
              );
            })}
          </div>
        </section>
        </Reveal>

        {/* ---------------- Directory ---------------- */}
        <section id="categories" className="container-page scroll-mt-24 py-12 lg:py-16">
          <div className="lg:grid lg:grid-cols-[236px_minmax(0,1fr)] lg:gap-10">
            {/* Desktop sidebar */}
            <aside className="hidden lg:block">
              <div className="sticky top-24 space-y-5">
                <div>
                  <p className="eyebrow mb-3">All tools</p>
                  <nav className="space-y-0.5" aria-label="Tool categories">
                    <button
                      onClick={() => setSelectedCategory('all')}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium transition-colors ${
                        selectedCategory === 'all'
                          ? 'bg-accent-light text-accent'
                          : 'text-text-secondary hover:bg-surface hover:text-text-primary'
                      }`}
                    >
                      <LayoutGrid className="h-4 w-4" />
                      <span className="flex-1">Everything</span>
                      <span className="text-[11px] tabular-nums text-text-muted">{READY_TOOLS.length}</span>
                    </button>

                    {ACTIVE_USER_CATEGORIES.map(cat => {
                      const Icon = CATEGORY_ICONS[cat.id] || Zap;
                      const active = selectedCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          onClick={() => openCategory(cat.id)}
                          className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium transition-colors ${
                            active
                              ? 'bg-accent-light text-accent'
                              : 'text-text-secondary hover:bg-surface hover:text-text-primary'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          <span className="flex-1">{cat.name}</span>
                          <span className="text-[11px] tabular-nums text-text-muted">{cat.toolCount}</span>
                        </button>
                      );
                    })}
                  </nav>
                </div>

                <div className="toon rounded-2xl bg-[#E4FBF1] p-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-pop-ink bg-pop-mint text-pop-ink dark:border-black">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <p className="mt-3 text-[12px] font-semibold text-text-primary">Private by design</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-text-secondary">
                    Tools process data locally. Nothing is sent to a server.
                  </p>
                  <Link
                    href="/legal/data-guarantee"
                    className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-accent hover:underline"
                  >
                    Read the guarantee <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </aside>

            {/* Directory content */}
            <div ref={directoryRef} className="scroll-mt-24">
              <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                  <p className="eyebrow mb-1">
                    {activeTab === 'saved'
                      ? 'Saved tools'
                      : activeTab === 'popular'
                      ? 'Most searched'
                      : activeTab === 'picks'
                      ? 'Quick wins'
                      : 'Directory'}
                  </p>
                  <h2 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-[28px]">
                    {activeCategory ? activeCategory.name : 'Every tool'}
                    <span className="ml-2 align-middle text-sm font-normal text-text-muted">
                      {displayedTools.length} {displayedTools.length === 1 ? 'tool' : 'tools'}
                    </span>
                  </h2>
                </div>

                <div className="flex w-full items-center gap-1.5 rounded-xl border-2 border-pop-ink bg-surface p-1 shadow-toon-sm dark:border-black sm:w-auto" role="tablist" aria-label="Tool filters">
                  {TABS.map(tab => (
                    <button
                      key={tab.id}
                      role="tab"
                      aria-selected={activeTab === tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-[12px] font-extrabold transition-colors sm:flex-none ${
                        activeTab === tab.id
                          ? 'bg-pop-sun text-pop-ink'
                          : 'text-text-muted hover:text-text-primary'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Directory search */}
              <div className="relative mb-4">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by name, task or keyword…"
                  className="toon-input h-12 w-full rounded-xl pl-11 pr-10 text-[14px] font-semibold text-text-primary placeholder:font-normal placeholder:text-text-muted"
                  aria-label="Filter tools"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-text-muted hover:text-text-primary"
                    aria-label="Clear filter"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Mobile category chips */}
              <div className="mb-5 flex gap-2 overflow-x-auto pb-1 no-scrollbar lg:hidden">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`shrink-0 rounded-full border px-3.5 py-2 text-[12px] font-medium transition-colors ${
                    selectedCategory === 'all'
                      ? 'border-accent bg-accent-light text-accent'
                      : 'border-border-subtle bg-surface text-text-secondary'
                  }`}
                >
                  All
                </button>
                {ACTIVE_USER_CATEGORIES.map(cat => {
                  const Icon = CATEGORY_ICONS[cat.id] || Zap;
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => openCategory(cat.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12px] font-medium transition-colors ${
                        active
                          ? 'border-accent bg-accent-light text-accent'
                          : 'border-border-subtle bg-surface text-text-secondary'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {cat.title}
                    </button>
                  );
                })}
              </div>

              {displayedTools.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border-strong bg-surface px-6 py-16 text-center">
                  <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-canvas text-text-muted">
                    <Search className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-medium text-text-primary">
                    {activeTab === 'saved' ? 'No saved tools yet' : 'No tools match this filter'}
                  </p>
                  <p className="mx-auto mt-1 max-w-sm text-[13px] text-text-secondary">
                    {activeTab === 'saved'
                      ? 'Tap the heart on any tool to keep it here.'
                      : 'Try a broader search, or browse everything.'}
                  </p>
                  <button
                    onClick={resetFilters}
                    className="mt-4 rounded-lg bg-accent px-4 py-2 text-[12px] font-semibold text-white hover:bg-accent-hover"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
                  {/* Filtering happens as you type, so the cards only fade (no sliding layout animation across 164 cards). */}
                  <AnimatePresence initial={false}>
                    {visibleTools.map(tool => (
                      <m.div
                        key={tool.id}
                        initial={shouldReduceMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.12, ease: EASE }}
                      >
                        <ToolCard
                          tool={tool}
                          isFavorite={favorites.includes(tool.id)}
                          onToggleFavorite={toggleFavorite}
                        />
                      </m.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}

              {displayedTools.length > TOOLS_PER_PAGE && (
                <div className="mt-6 flex flex-col items-center gap-3">
                  <p role="status" className="text-[12.5px] font-semibold text-text-muted">
                    Showing {visibleTools.length} of {displayedTools.length} tools
                  </p>
                  {hiddenCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount((n) => n + TOOLS_PER_PAGE)}
                      className="toon-press inline-flex min-h-[48px] items-center justify-center rounded-2xl border-2 border-pop-ink bg-pop-sun px-6 font-display text-[14px] font-extrabold text-pop-ink shadow-toon-sm dark:border-black"
                    >
                      Load {Math.min(TOOLS_PER_PAGE, hiddenCount)} more
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ---------------- How it works ---------------- */}
<Reveal>
        <section className="border-y border-border-subtle bg-surface">
          <div className="container-page grid gap-8 py-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:py-16">
            <m.div {...reveal()}>
              <p className="eyebrow">How it works</p>
              <h2 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">
                Three steps. No queues, no fees.
              </h2>
              <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-text-secondary">
                Pick a tool, enter your data, and copy the result. Everything that can run in a
                browser runs in this browser — which is why it is instant.
              </p>
              <Link
                href="/legal/data-guarantee"
                className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent hover:underline"
              >
                How privacy works <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </m.div>

            <div className="stagger-in grid gap-3 sm:grid-cols-3">
              {[
                { title: 'Choose a tool', body: 'Search or browse eight groups. Every listing is a working tool, not a placeholder.' },
                { title: 'Work locally', body: 'Files and text stay in browser memory. Nothing is uploaded or retained.' },
                { title: 'Take the result', body: 'Copy the output or download the file. No watermark, no payment, ever.' }
              ].map((step, index) => (
                <m.div
                  key={step.title}
                  {...reveal(index * 0.06)}
                  className="rounded-xl border border-border-subtle bg-canvas p-4"
                >
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-white">
                    {index + 1}
                  </span>
                  <p className="mt-3 text-[13px] font-semibold text-text-primary">{step.title}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-text-secondary">{step.body}</p>
                </m.div>
              ))}
            </div>
          </div>
        </section>
        </Reveal>

        {/* ---------------- CTA ---------------- */}
<Reveal>
        <section className="container-page py-12 lg:py-16">
          <m.div
            {...reveal()}
            className="toon relative overflow-hidden rounded-3xl bg-accent px-6 py-10 sm:px-10 lg:flex lg:items-center lg:justify-between lg:py-12"
          >
            <div className="hero-grid pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
            <div className="relative max-w-xl">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-white/80">Roadmap</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Missing a tool you use every week?
              </h2>
              <p className="mt-2 text-[13px] font-medium leading-relaxed text-white/85 sm:text-sm">
                Tell us the workflow. We add focused, private utilities based on real requests —
                no bloat, no fees.
              </p>
            </div>
            <button
              onClick={() => setIsRequestModalOpen(true)}
              className="toon-press relative mt-6 inline-flex items-center gap-2 rounded-xl border-2 border-pop-ink bg-pop-sun px-5 py-3 font-display text-[13px] font-extrabold text-pop-ink shadow-toon-sm dark:border-black lg:mt-0"
            >
              Request a tool <ArrowRight className="h-4 w-4" />
            </button>
          </m.div>
        </section>
        </Reveal>

        {/* ---------------- FAQ ---------------- */}
<Reveal>
        <section className="border-t border-border-subtle bg-surface">
          <div className="container-page grid gap-8 py-14 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16 lg:py-20">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <p className="eyebrow mb-2">Frequently asked</p>
              <h2 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
                Straight answers, no fine print.
              </h2>
              <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-text-secondary">
                Banao Buzz is built around one rule: your data stays on your device. Here is how
                the suite works in practice.
              </p>
              <Link
                href="/legal/data-guarantee"
                className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent hover:underline"
              >
                Read the privacy guarantee <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-border-subtle border-y border-border-subtle">
              {faqs.map((faq, index) => {
                const isOpen = openFaqIndex === index;
                const answerId = `faq-answer-${index}`;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                      className="flex w-full items-center justify-between gap-4 py-4 text-left"
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                    >
                      <span className="text-[14px] font-medium text-text-primary">{faq.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-text-muted transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <m.div
                          id={answerId}
                          initial={shouldReduceMotion ? false : { height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: EASE }}
                          className="overflow-hidden"
                        >
                          <p className="pb-4 pr-8 text-[13px] leading-relaxed text-text-secondary">{faq.a}</p>
                        </m.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
        </Reveal>
      </main>

      <Footer />

      <MobileDock
        saved={activeTab === 'saved'}
        onHome={() => window.scrollTo({ top: 0, behavior: shouldReduceMotion ? 'auto' : 'smooth' })}
        onBrowse={() => { setActiveTab('all'); scrollToDirectory(); }}
        onSaved={() => { setActiveTab('saved'); setSelectedCategory('all'); scrollToDirectory(); }}
      />

      <RequestToolModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
      />
    </div>
  );
}
