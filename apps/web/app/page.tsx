'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { InteractiveTourHero } from '@/components/InteractiveTourHero';
import { ZeroServerPipeline } from '@/components/ZeroServerPipeline';
import { OdooCategoryGrid } from '@/components/OdooCategoryGrid';
import { EnterpriseComparisonMatrix } from '@/components/EnterpriseComparisonMatrix';
import { ToolCard } from '@/components/ToolCard';
import { TOOL_CATEGORIES, ACTIVE_CATEGORIES, TOTAL_READY_TOOLS_COUNT, searchTools } from '@banao/tool-registry';
import type { ToolCategory } from '@banao/shared-types';
import { Search, ShieldCheck, Zap, Download, ArrowRight, Star } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function PublicEnterpriseHomePage() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [visibleCount, setVisibleCount] = useState(24);
  const [favorites, setFavorites] = useState<string[]>([]);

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
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#111827] font-sans selection:bg-[#0F62FE] selection:text-white">
      <Navbar />

      <main className="flex-1 space-y-16 py-12">
        {/* ============================================================ */}
        {/* 1. INTERACTIVE TOUR HERO (Above the fold, Interactive Workstation) */}
        {/* ============================================================ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <InteractiveTourHero />
        </section>

        {/* ============================================================ */}
        {/* 2. ZERO-SERVER LOCAL PIPELINE VISUAL STRIP */}
        {/* ============================================================ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ZeroServerPipeline />
        </section>

        {/* ============================================================ */}
        {/* 3. ODOO-STYLE INTERACTIVE CATEGORY APP GRID (28 Domains) */}
        {/* ============================================================ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <OdooCategoryGrid onSelectCategory={(catId) => setSelectedCategory(catId)} />
        </section>

        {/* ============================================================ */}
        {/* 4. INSTANT SEARCH & FULL TOOL LIBRARY (584 Tools) */}
        {/* ============================================================ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#E2E5EB]">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-[#6B7280]">
                Interactive Directory
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#111827] tracking-tight">
                {selectedCategory === 'all' ? `All ${TOTAL_READY_TOOLS_COUNT} Verified In-Browser Tools` : ACTIVE_CATEGORIES.find((c: ToolCategory) => c.id === selectedCategory)?.title}
              </h2>
            </div>

            {/* Live Search Bar */}
            <div className="w-full sm:w-80 relative">
              <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(24);
                }}
                placeholder="Search tools (JSON, PDF, SVG, Calc)..."
                className="w-full pl-9 pr-3 py-2 rounded-md border border-[#E2E5EB] bg-white text-xs text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#0F62FE] shadow-enterprise"
              />
            </div>
          </div>

          {/* Quick Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
            <button
              onClick={() => {
                setSelectedCategory('all');
                setVisibleCount(24);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-[#0F62FE] text-white shadow-sm'
                  : 'bg-white text-[#4B5563] hover:text-[#111827] border border-[#E2E5EB] hover:border-[#CBD5E1]'
              }`}
            >
              All Categories ({TOTAL_READY_TOOLS_COUNT})
            </button>
            {ACTIVE_CATEGORIES.slice(0, 10).map((cat: ToolCategory) => (
              <button
                key={cat.id}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setVisibleCount(24);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-[#0F62FE] text-white shadow-sm'
                    : 'bg-white text-[#4B5563] hover:text-[#111827] border border-[#E2E5EB] hover:border-[#CBD5E1]'
                }`}
              >
                {cat.title} ({cat.toolCount})
              </button>
            ))}
          </div>

          {/* Cards Grid with Odoo/Zoho enterprise styling */}
          {displayedTools.length === 0 ? (
            <div className="p-16 text-center rounded-xl bg-white border border-[#E2E5EB] shadow-enterprise">
              <p className="text-[#4B5563] text-sm mb-2">No tools match your query &quot;{searchQuery}&quot;.</p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="px-4 py-2 rounded-md bg-[#0F62FE] text-xs text-white hover:bg-[#0353E9] transition-colors"
              >
                Reset Search Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {displayedTools.map((tool) => (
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
            <div className="mt-8 text-center">
              <button
                onClick={() => setVisibleCount(prev => prev + 24)}
                className="px-6 py-2.5 rounded-md bg-white border border-[#E2E5EB] hover:border-[#CBD5E1] text-xs font-bold text-[#111827] transition-colors shadow-enterprise"
              >
                Load More Tools ({filteredTools.length - displayedTools.length} remaining)
              </button>
            </div>
          )}
        </section>

        {/* ============================================================ */}
        {/* 5. ARCHITECTURAL COMPARISON MATRIX */}
        {/* ============================================================ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <EnterpriseComparisonMatrix />
        </section>

        {/* ============================================================ */}
        {/* 6. ENTERPRISE CTA BANNER (Launch Suite) */}
        {/* ============================================================ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="p-8 sm:p-12 rounded-xl bg-white border border-[#E2E5EB] text-[#111827] flex flex-col md:flex-row items-center justify-between gap-6 shadow-enterprise-lg">
            <div className="space-y-2 text-center md:text-left">
              <span className="text-xs font-mono uppercase tracking-wider text-[#0F62FE]">Enterprise Deployment</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827]">
                Launch the Authenticated Desktop Workstation
              </h2>
              <p className="text-xs sm:text-sm text-[#4B5563] max-w-xl">
                Persistent left app rail, Odoo-style 9-dot app switcher, smart file dropzone, and side-by-side split execution canvas.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
              <Link
                href="/dashboard"
                className="px-6 py-3 rounded-md bg-[#0F62FE] hover:bg-[#0043CE] text-white font-bold text-xs transition-colors shadow-sm"
              >
                Launch Workstation
              </Link>
              <Link
                href="/legal/data-guarantee"
                className="px-5 py-3 rounded-md bg-white border border-[#E2E5EB] hover:bg-[#F8F9FA] text-[#4B5563] font-semibold text-xs transition-colors shadow-enterprise"
              >
                Privacy Guarantee
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
