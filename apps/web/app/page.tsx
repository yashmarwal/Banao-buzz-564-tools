'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ToolCard } from '@/components/ToolCard';
import { TOOL_CATEGORIES, searchTools } from '@banao/tool-registry';
import { Search, ShieldCheck, Zap, Download, Sparkles, ArrowRight, Star } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function PublicHomePage() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [visibleCount, setVisibleCount] = useState(24);
  const [favorites, setFavorites] = useState<string[]>([]);

  // Filter tools based on query and category
  const filteredTools = useMemo(() => {
    return searchTools(searchQuery, selectedCategory);
  }, [searchQuery, selectedCategory]);

  const displayedTools = useMemo(() => {
    return filteredTools.slice(0, visibleCount);
  }, [filteredTools, visibleCount]);

  const toggleFavorite = (toolId: string) => {
    setFavorites(prev => 
      prev.includes(toolId) ? prev.filter(id => id !== toolId) : [...prev, toolId]
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#09090b] text-zinc-100 font-sans selection:bg-[#ff4400] selection:text-white">
      <Navbar />

      <main className="flex-1">
        {/* ============================================================ */}
        {/* HERO SECTION (Simple, Friendly, SaaS-Grade) */}
        {/* ============================================================ */}
        <section className="relative px-4 sm:px-6 lg:px-8 pt-16 pb-12 max-w-7xl mx-auto text-center border-b border-zinc-800/80">
          {/* Subtle Tag */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 mb-6">
            <span className="w-2 h-2 rounded-full bg-[#ff4400] animate-pulse"></span>
            <span className="font-mono">584 Free In-Browser Tools &bull; Zero Server Tracking</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight sm:leading-none mb-6">
            Every Online Tool You Need. <br className="hidden sm:inline" />
            <span className="text-zinc-400 font-normal">Fast, Private & In Your Browser.</span>
          </h1>

          <p className="text-sm sm:text-base text-zinc-400 max-w-2xl mx-auto mb-8 leading-relaxed">
            Free PDF utilities, financial calculators, unit converters, developer tools, image editors, and crypto formatters. No file uploads, no watermarks, and zero data retained.
          </p>

          {/* Prominent Instant Search Bar */}
          <div className="max-w-2xl mx-auto relative mb-6">
            <Search className="w-5 h-5 text-zinc-400 absolute left-4 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(24);
              }}
              placeholder="Search 584 tools (e.g. JSON, PDF, Mortgage, Base64, Compress, SVG)..."
              className="w-full pl-12 pr-4 py-3.5 rounded-lg bg-zinc-900/90 border border-zinc-700/80 hover:border-zinc-600 focus:border-[#ff4400] text-sm text-white placeholder-zinc-500 focus:outline-none transition-all shadow-xl"
            />
            {searchQuery && (
              <span className="absolute right-4 top-4 text-xs font-mono text-zinc-400">
                {filteredTools.length} found
              </span>
            )}
          </div>

          {/* Quick Category Filter Pills */}
          <div className="flex items-center justify-center gap-1.5 flex-wrap max-w-4xl mx-auto">
            <button
              onClick={() => {
                setSelectedCategory('all');
                setVisibleCount(24);
              }}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-[#ff4400] text-white shadow-sm'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800 hover:border-zinc-700'
              }`}
            >
              All Tools (584)
            </button>
            {TOOL_CATEGORIES.slice(0, 8).map(cat => (
              <button
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setVisibleCount(24);
                }}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-[#ff4400] text-white shadow-sm'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800 hover:border-zinc-700'
                }`}
              >
                {cat.title}
              </button>
            ))}
          </div>
        </section>

        {/* ============================================================ */}
        {/* TOOL DIRECTORY GRID (User-Friendly Cards) */}
        {/* ============================================================ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                {selectedCategory === 'all' ? 'Featured Tools' : TOOL_CATEGORIES.find(c => c.id === selectedCategory)?.title}
              </h2>
              <p className="text-xs text-zinc-400">
                Showing {displayedTools.length} of {filteredTools.length} available utilities
              </p>
            </div>

            <Link
              href="/dashboard"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#ff4400] hover:text-[#ff5511] transition-colors"
            >
              <span>Switch to SaaS Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Cards Grid */}
          {displayedTools.length === 0 ? (
            <div className="p-16 text-center rounded-xl bg-zinc-900/40 border border-zinc-800">
              <p className="text-zinc-400 text-sm mb-2">No tools match your query &quot;{searchQuery}&quot;.</p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="px-4 py-2 rounded bg-zinc-800 text-xs text-white hover:bg-zinc-700 transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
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

          {/* Load More Button */}
          {displayedTools.length < filteredTools.length && (
            <div className="mt-10 text-center">
              <button
                onClick={() => setVisibleCount(prev => prev + 24)}
                className="px-6 py-2.5 rounded-md bg-zinc-900 border border-zinc-700 hover:border-zinc-500 text-xs font-semibold text-white transition-colors"
              >
                Load More Tools ({filteredTools.length - displayedTools.length} remaining)
              </button>
            </div>
          )}
        </section>

        {/* ============================================================ */}
        {/* VALUE PROPOSITIONS & GUARANTEES */}
        {/* ============================================================ */}
        <section className="border-t border-zinc-800 bg-[#0c0c0e] py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="text-2xl font-bold text-white tracking-tight mb-2">
                Engineered for Speed, Privacy & Simplicity
              </h2>
              <p className="text-xs text-zinc-400">
                Why thousands of creators, engineers, and finance pros rely on Banao Buzz daily.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="p-6 rounded-lg bg-zinc-900/40 border border-zinc-800 space-y-3">
                <div className="w-10 h-10 rounded-md bg-zinc-800 flex items-center justify-center text-[#ff4400]">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-white text-base">Zero Server Storage</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Your files, text, and data never touch our servers. Calculations run directly in your local browser sandbox via WebAssembly and Web Crypto.
                </p>
              </div>

              <div className="p-6 rounded-lg bg-zinc-900/40 border border-zinc-800 space-y-3">
                <div className="w-10 h-10 rounded-md bg-zinc-800 flex items-center justify-center text-[#ff4400]">
                  <Download className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-white text-base">Installable Offline PWA</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Install Banao Buzz directly to your Mac, Windows, iPhone, or Android home screen. Access top utilities completely offline on airplanes.
                </p>
              </div>

              <div className="p-6 rounded-lg bg-zinc-900/40 border border-zinc-800 space-y-3">
                <div className="w-10 h-10 rounded-md bg-zinc-800 flex items-center justify-center text-[#ff4400]">
                  <Zap className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-white text-base">Instant & Ad-Free</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  No subscriptions, no pop-up cookie traps, and no credit meters. Instant calculations and outputs with 1-click clipboard copy.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================ */}
        {/* CALL TO ACTION (To Dashboard) */}
        {/* ============================================================ */}
        <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center">
          <div className="p-8 sm:p-12 rounded-xl bg-zinc-900 border border-zinc-800 relative overflow-hidden">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">
              Ready to streamline your workflow?
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-xl mx-auto mb-6">
              Access the personal SaaS Dashboard to track your most-used tools, pin your favorite calculators, and run batch utilities.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/dashboard"
                className="w-full sm:w-auto px-6 py-3 rounded-md bg-[#ff4400] hover:bg-[#ff5511] font-semibold text-xs text-white transition-colors"
              >
                Launch SaaS Dashboard
              </Link>
              <Link
                href="/legal/data-guarantee"
                className="w-full sm:w-auto px-6 py-3 rounded-md bg-zinc-800 hover:bg-zinc-700 font-medium text-xs text-zinc-200 transition-colors"
              >
                Read Zero-Retention Guarantee
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
