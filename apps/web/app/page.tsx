'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Search, ShieldCheck, Zap, Download, ArrowRight, Heart, Sparkles,
  HelpCircle, ChevronDown, CheckCircle2, History, Star,
  FileText, Image as ImageIcon, Calculator, ArrowLeftRight, Briefcase, Smile
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ToolCard } from '@/components/ToolCard';
import { RequestToolModal } from '@/components/RequestToolModal';
import {
  READY_TOOLS,
  USER_CATEGORIES,
  ACTIVE_USER_CATEGORIES,
  searchToolsSmart,
  getUserCategoryForTool,
  UserCategoryId
} from '@banao/tool-registry';
import { ToolItem } from '@banao/shared-types';

const CATEGORY_ICONS: Record<UserCategoryId, React.ComponentType<{ className?: string }>> = {
  pdf: FileText,
  image: ImageIcon,
  converter: ArrowLeftRight,
  calculator: Calculator,
  professional: Briefcase,
  fun: Smile
};

const POPULAR_SLUGS = [
  'image-compressor',
  'pdf-merger',
  'mortgage-amortization-calculator',
  'unit-converter-length-mass-volume-temp-speed',
  'qr-code-generator',
  'clinical-bmi-healthy-weight-calculator',
  'gst-vat-invoice-generator',
  'word-character-counter',
  'json-formatter-validator-tree-viewer',
  'countdown-timer-with-alarm-presets',
  'sign-pdf-digital-signature-pad',
  'strong-password-generator'
];

const NEW_SLUGS = [
  'ats-friendly-resume-builder',
  'youtube-thumbnail-downloader',
  'css-mesh-gradient-generator',
  'vintage-typewriter-audio-simulator',
  'game-2048-offline-puzzle',
  'gps-photo-stamper-geotagger',
  'linkedin-profile-frame-editor',
  'email-eml-to-pdf-converter'
];

export default function NormalUserHomePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'all' | 'popular' | 'new' | 'favourites'>('all');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recents, setRecents] = useState<string[]>([]);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  // Read URL search params safely on client mount without CSR bailout
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const cat = params.get('category');
      if (cat) {
        setSelectedCategory(cat);
      }
    } catch { }
  }, []);

  // Load favourites and recents safely from localStorage
  useEffect(() => {
    try {
      const storedFavs = localStorage.getItem('banao_favourites_v1');
      if (storedFavs) {
        const parsed = JSON.parse(storedFavs);
        if (Array.isArray(parsed)) setFavorites(parsed);
      }

      const storedRecents = localStorage.getItem('banao_recents_v1');
      if (storedRecents) {
        const parsed = JSON.parse(storedRecents);
        if (Array.isArray(parsed)) setRecents(parsed);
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

  // Filter tools based on search query, category, and active tab
  const displayedTools = useMemo(() => {
    let pool = READY_TOOLS;

    // Apply Tab filter
    if (activeTab === 'popular') {
      pool = pool.filter(t => POPULAR_SLUGS.includes(t.slug) || POPULAR_SLUGS.includes(t.id));
    } else if (activeTab === 'new') {
      pool = pool.filter(t => NEW_SLUGS.includes(t.slug) || NEW_SLUGS.includes(t.id));
    } else if (activeTab === 'favourites') {
      pool = pool.filter(t => favorites.includes(t.id) || favorites.includes(t.slug));
    }

    // Apply smart typo & synonym search
    if (searchQuery.trim()) {
      const matched = searchToolsSmart(searchQuery, selectedCategory === 'all' ? undefined : selectedCategory);
      const matchedSlugs = new Set(matched.map(m => m.tool.slug));
      return matched.map(m => m.tool).filter(t => pool.some(p => p.slug === t.slug));
    }

    // Apply category filter
    if (selectedCategory !== 'all') {
      pool = pool.filter(t => getUserCategoryForTool(t) === selectedCategory);
    }

    return pool;
  }, [searchQuery, selectedCategory, activeTab, favorites]);

  // Favorite tool objects for top strip
  const favoriteTools = useMemo(() => {
    return READY_TOOLS.filter(t => favorites.includes(t.id) || favorites.includes(t.slug));
  }, [favorites]);

  // Recent tool objects for top strip
  const recentTools = useMemo(() => {
    return recents
      .map(idOrSlug => READY_TOOLS.find(t => t.id === idOrSlug || t.slug === idOrSlug))
      .filter(Boolean) as ToolItem[];
  }, [recents]);

  const faqs = [
    {
      q: 'Is Banao Buzz 100% free to use?',
      a: 'Yes, completely free. There are no paid tiers, no trial expiration dates, and no credit card requirements.'
    },
    {
      q: 'Do I need to create an account or sign up?',
      a: 'No. You can use every tool immediately without providing an email, username, or password.'
    },
    {
      q: 'Will my generated files or PDFs have watermarks?',
      a: 'Never. All documents, invoices, receipts, and images you create or convert are 100% clean and watermark-free.'
    },
    {
      q: 'Are my files and personal numbers uploaded to your servers?',
      a: 'No. Every calculation and file modification runs entirely inside your device\'s web browser. Your sensitive files and private inputs are never transmitted over the internet.'
    },
    {
      q: 'Can I use these tools on my phone or tablet offline?',
      a: 'Yes! Banao Buzz is built as a Progressive Web App (PWA). Once loaded, the tools work smoothly on mobile and can even be installed directly to your home screen for offline use.'
    },
    {
      q: 'Can I use the outputs for commercial or business work?',
      a: 'Yes. All invoices, pay stubs, code outputs, and processed documents are yours to use freely for personal or business purposes.'
    }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-text-primary selection:bg-accent selection:text-white transition-colors duration-150">
      <Navbar />

      <main className="flex-1 space-y-12 sm:space-y-16 py-8 sm:py-12">
        {/* ============================================================ */}
        {/* 1. HERO SECTION: One-Line Promise + Instant Search Box       */}
        {/* ============================================================ */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Runs on your device &bull; Zero files uploaded</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-text-primary tracking-tight leading-tight">
            Free, private tools that run on your device.
          </h1>

          <p className="text-sm sm:text-lg text-text-secondary max-w-2xl mx-auto leading-relaxed">
            No signups, no watermarks, no limits. Fast utilities for PDFs, images, unit conversions, everyday calculations, and documents.
          </p>

          {/* Prominent Live Search Box with Cmd+K hint */}
          <div className="max-w-2xl mx-auto relative pt-2">
            <div className="relative flex items-center">
              <Search className="w-5 h-5 text-text-muted absolute left-4 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any tool (e.g. 'emi', 'compress photo', 'pdf join', 'qr')..."
                className="w-full pl-12 pr-28 py-3.5 sm:py-4 rounded-2xl border border-border-subtle bg-surface text-sm sm:text-base text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 shadow-md transition-all"
                aria-label="Search tools"
              />
              <div className="absolute right-3.5 flex items-center gap-1.5">
                {searchQuery ? (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="p-1 rounded-md text-text-muted hover:text-text-primary text-xs"
                    aria-label="Clear search"
                  >
                    Clear
                  </button>
                ) : (
                  <kbd className="hidden sm:inline-block px-2 py-1 text-[11px] font-mono rounded-lg bg-canvas border border-border-subtle text-text-muted shadow-sm">
                    ⌘K
                  </kbd>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* 2. FAVOURITES STRIP (If user has marked any favourites)      */}
        {/* ============================================================ */}
        {favoriteTools.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 fill-red-500 text-red-500" />
                  <h3 className="text-xs sm:text-sm font-bold text-text-primary">
                    Your Saved Favourites ({favoriteTools.length})
                  </h3>
                </div>
                <button
                  onClick={() => setActiveTab('favourites')}
                  className="text-xs font-semibold text-accent hover:underline"
                >
                  View all
                </button>
              </div>

              <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-none">
                {favoriteTools.map(tool => (
                  <Link
                    key={tool.id}
                    href={`/tool/${tool.slug}`}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface border border-border-subtle hover:border-accent text-xs font-semibold text-text-primary whitespace-nowrap shadow-sm hover:shadow transition-all"
                  >
                    <span className="truncate max-w-[180px]">{tool.title}</span>
                    <ArrowRight className="w-3 h-3 text-text-muted" />
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ============================================================ */}
        {/* 3. THE 6 USER-FACING CATEGORIES BAR                          */}
        {/* ============================================================ */}
        <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                Explore by Category
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-text-primary tracking-tight">
                {selectedCategory === 'all' ? 'All In-Browser Utilities' : ACTIVE_USER_CATEGORIES.find(c => c.id === selectedCategory)?.name}
              </h2>
            </div>

            {/* Filter Tabs: All, Most Popular, New, Favourites */}
            <div className="flex items-center p-1 rounded-xl bg-surface border border-border-subtle shadow-sm text-xs font-semibold">
              <button
                onClick={() => { setActiveTab('all'); setSelectedCategory('all'); }}
                className={`px-3 py-1.5 rounded-lg transition-all ${activeTab === 'all' ? 'bg-accent text-white shadow-sm' : 'text-text-secondary hover:text-text-primary'}`}
              >
                All Tools
              </button>
              <button
                onClick={() => { setActiveTab('popular'); setSelectedCategory('all'); }}
                className={`px-3 py-1.5 rounded-lg transition-all ${activeTab === 'popular' ? 'bg-accent text-white shadow-sm' : 'text-text-secondary hover:text-text-primary'}`}
              >
                Most Popular
              </button>
              <button
                onClick={() => { setActiveTab('new'); setSelectedCategory('all'); }}
                className={`px-3 py-1.5 rounded-lg transition-all ${activeTab === 'new' ? 'bg-accent text-white shadow-sm' : 'text-text-secondary hover:text-text-primary'}`}
              >
                New
              </button>
              <button
                onClick={() => { setActiveTab('favourites'); setSelectedCategory('all'); }}
                className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 ${activeTab === 'favourites' ? 'bg-accent text-white shadow-sm' : 'text-text-secondary hover:text-text-primary'}`}
              >
                <Heart className={`w-3 h-3 ${activeTab === 'favourites' ? 'fill-white' : ''}`} />
                <span>Favourites</span>
              </button>
            </div>
          </div>

          {/* 6 Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${selectedCategory === 'all'
                ? 'bg-text-primary text-canvas shadow-sm font-bold'
                : 'bg-surface text-text-secondary hover:text-text-primary border border-border-subtle hover:border-border-strong'
                }`}
            >
              All Categories ({READY_TOOLS.length})
            </button>

            {ACTIVE_USER_CATEGORIES.map(cat => {
              const Icon = CATEGORY_ICONS[cat.id] || Zap;
              const isSelected = selectedCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    // Reset tab to 'all' so the category filter actually applies,
                    // but preserve 'favourites' so users can filter favourites by category.
                    if (activeTab !== 'favourites') {
                      setActiveTab('all');
                    }
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${isSelected
                    ? 'bg-text-primary text-canvas shadow-sm font-bold'
                    : 'bg-surface text-text-secondary hover:text-text-primary border border-border-subtle hover:border-border-strong'
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{cat.name} ({cat.toolCount})</span>
                </button>
              );
            })}
          </div>

          {/* Tool Cards Grid */}
          {displayedTools.length === 0 ? (
            <div className="p-16 text-center rounded-2xl bg-surface border border-border-subtle space-y-3">
              <p className="text-text-secondary text-sm">
                No tools found matching your current filter.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setActiveTab('all');
                }}
                className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors shadow-sm"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
              {displayedTools.map(tool => (
                <ToolCard
                  key={tool.id}
                  tool={tool}
                  isFavorite={favorites.includes(tool.id)}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )}
        </section>

        {/* ============================================================ */}
        {/* 4. "REQUEST A TOOL" CALLOUT BANNER                           */}
        {/* ============================================================ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-r from-accent/10 via-purple-500/10 to-pink-500/10 border border-accent/20 flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left">
            <div className="space-y-1.5 max-w-xl">
              <h3 className="text-xl sm:text-2xl font-extrabold text-text-primary">
                Need a specific tool or calculation?
              </h3>
              <p className="text-xs sm:text-sm text-text-secondary">
                Tell us what you need. We build simple, honest, and 100% private in-browser utilities based on real user suggestions.
              </p>
            </div>
            <button
              onClick={() => setIsRequestModalOpen(true)}
              className="px-6 py-3 rounded-2xl bg-accent hover:bg-accent-hover text-white text-xs sm:text-sm font-bold shadow-md transition-all whitespace-nowrap cursor-pointer active:scale-95"
            >
              Request a Tool
            </button>
          </div>
        </section>

        {/* ============================================================ */}
        {/* 5. HONEST & TRANSPARENT FAQ SECTION                          */}
        {/* ============================================================ */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pt-4">
          <div className="text-center space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              Frequently Asked Questions
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight">
              Honest Answers About Banao Buzz
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              const answerId = `faq-answer-${index}`;
              return (
                <div
                  key={index}
                  className="rounded-2xl border border-border-subtle bg-surface overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-text-primary hover:text-accent transition-colors"
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`w-4 h-4 text-text-muted shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-accent' : ''}`} />
                  </button>
                  {isOpen && (
                    <div
                      id={answerId}
                      className="px-5 pb-5 text-xs sm:text-sm text-text-secondary leading-relaxed border-t border-border-subtle/50 pt-3"
                    >
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />

      <RequestToolModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
      />
    </div>
  );
}
