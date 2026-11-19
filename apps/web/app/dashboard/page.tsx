'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ToolCard } from '@/components/ToolCard';
import { useAuth } from '@/context/AuthContext';
import { ALL_TOOLS, TOOL_CATEGORIES, searchTools, getToolBySlug } from '@banao/tool-registry';
import { 
  BarChart2, Star, Zap, ShieldCheck, History, ArrowRight, 
  Search, Lock, Sparkles, TrendingUp, Layers
} from 'lucide-react';

export default function DashboardPage() {
  const { user, usageMetrics, signInWithDemo } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [favorites, setFavorites] = useState<string[]>(['json-formatter-validator-tree-viewer', 'mortgage-amortization-calculator']);

  // Most used tools resolved from usage metrics
  const mostUsedTools = useMemo(() => {
    if (!usageMetrics || usageMetrics.length === 0) {
      // Default recommended starters if zero executions yet
      return [
        { tool: getToolBySlug('json-formatter-validator-tree-viewer')!, count: 12 },
        { tool: getToolBySlug('mortgage-amortization-calculator')!, count: 8 },
        { tool: getToolBySlug('strong-password-generator')!, count: 6 },
        { tool: getToolBySlug('base64-text-file-encoder-decoder')!, count: 5 }
      ].filter(item => Boolean(item.tool));
    }

    return [...usageMetrics]
      .sort((a, b) => b.usageCount - a.usageCount)
      .slice(0, 6)
      .map(m => ({
        tool: getToolBySlug(m.toolId) || ALL_TOOLS.find(t => t.id === m.toolId),
        count: m.usageCount
      }))
      .filter(item => Boolean(item.tool)) as { tool: any; count: number }[];
  }, [usageMetrics]);

  // Favorite tools
  const favoriteToolsList = useMemo(() => {
    return favorites
      .map(id => ALL_TOOLS.find(t => t.id === id || t.slug === id))
      .filter(Boolean);
  }, [favorites]);

  const toggleFavorite = (toolId: string) => {
    setFavorites(prev =>
      prev.includes(toolId) ? prev.filter(id => id !== toolId) : [...prev, toolId]
    );
  };

  const filteredTools = useMemo(() => {
    return searchTools(searchQuery, selectedCategory);
  }, [searchQuery, selectedCategory]);

  return (
    <div className="min-h-screen flex flex-col bg-[#09090b] text-zinc-100 font-sans selection:bg-[#ff4400] selection:text-white">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {/* ============================================================ */}
        {/* 1. DASHBOARD HEADER & GREETING */}
        {/* ============================================================ */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono uppercase tracking-wider text-zinc-500">
                SaaS Workbench Dashboard
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {user ? `Welcome back, ${user.displayName}` : 'Guest Workbench'}
            </h1>
          </div>

          {!user && (
            <div className="flex items-center gap-2">
              <button
                onClick={signInWithDemo}
                className="px-3.5 py-1.5 rounded-md bg-[#ff4400] hover:bg-[#ff5511] text-xs font-semibold text-white transition-colors shadow-sm"
              >
                Launch Verified Demo Session
              </button>
            </div>
          )}
        </div>

        {/* ============================================================ */}
        {/* 2. TELEMETRY & STATS METRICS BAR */}
        {/* ============================================================ */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg bg-[#0c0c0e] border border-zinc-800 space-y-1">
            <div className="flex items-center justify-between text-zinc-500 text-xs font-mono">
              <span>AVAILABLE SUITE</span>
              <Layers className="w-3.5 h-3.5 text-zinc-400" />
            </div>
            <div className="text-2xl font-bold text-white tabular-nums">584</div>
            <div className="text-[11px] text-zinc-400">Tools across 28 categories</div>
          </div>

          <div className="p-4 rounded-lg bg-[#0c0c0e] border border-zinc-800 space-y-1">
            <div className="flex items-center justify-between text-zinc-500 text-xs font-mono">
              <span>MOST USED TOOLS</span>
              <TrendingUp className="w-3.5 h-3.5 text-[#ff4400]" />
            </div>
            <div className="text-2xl font-bold text-white tabular-nums">
              {usageMetrics.reduce((sum, m) => sum + m.usageCount, 0)}
            </div>
            <div className="text-[11px] text-zinc-400">Total local executions</div>
          </div>

          <div className="p-4 rounded-lg bg-[#0c0c0e] border border-zinc-800 space-y-1">
            <div className="flex items-center justify-between text-zinc-500 text-xs font-mono">
              <span>FAVORITES</span>
              <Star className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-2xl font-bold text-white tabular-nums">
              {favorites.length}
            </div>
            <div className="text-[11px] text-zinc-400">Pinned quick shortcuts</div>
          </div>

          <div className="p-4 rounded-lg bg-[#0c0c0e] border border-zinc-800 space-y-1">
            <div className="flex items-center justify-between text-zinc-500 text-xs font-mono">
              <span>PRIVACY STATUS</span>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-sm font-semibold text-emerald-400 pt-1">
              Zero-Retention Active
            </div>
            <div className="text-[11px] text-zinc-400">Content kept in local RAM</div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* 3. MOST USED FEATURES (From Supabase Telemetry) */}
        {/* ============================================================ */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-[#ff4400]" />
              <h2 className="text-lg font-bold text-white tracking-tight">
                Most Used Features
              </h2>
            </div>
            <span className="text-xs font-mono text-zinc-500">
              Logged to Supabase (Usage Counters Only)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {mostUsedTools.map(({ tool, count }) => (
              <div 
                key={tool.id}
                className="p-4 rounded-lg bg-[#0c0c0e] border border-zinc-800 hover:border-zinc-700 transition-colors flex items-center justify-between"
              >
                <div className="flex-1 min-w-0 pr-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                      {tool.category}
                    </span>
                    <span className="px-1.5 py-0.2 rounded bg-zinc-800 text-[10px] font-mono text-[#ff4400]">
                      {count} runs
                    </span>
                  </div>
                  <h3 className="font-semibold text-xs text-white truncate">
                    {tool.title}
                  </h3>
                </div>
                <Link
                  href={`/tool/${tool.slug}`}
                  className="px-3 py-1.5 rounded bg-zinc-900 border border-zinc-700 hover:border-zinc-500 text-xs font-medium text-white transition-colors shrink-0"
                >
                  Open
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* ============================================================ */}
        {/* 4. PINNED / FAVORITE TOOLS */}
        {/* ============================================================ */}
        {favoriteToolsList.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              <h2 className="text-lg font-bold text-white tracking-tight">
                Pinned Shortcuts
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {favoriteToolsList.map(tool => (
                <ToolCard
                  key={tool!.id}
                  tool={tool!}
                  isFavorite={true}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          </section>
        )}

        {/* ============================================================ */}
        {/* 5. ALL 584 TOOLS DIRECTORY (SaaS Explorer) */}
        {/* ============================================================ */}
        <section className="space-y-6 pt-6 border-t border-zinc-800">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Full Tool Library
              </h2>
              <p className="text-xs text-zinc-400">
                Browse and execute all 584 tools in your private browser sandbox
              </p>
            </div>

            {/* Search Input */}
            <div className="w-full sm:w-72 relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter tools..."
                className="w-full pl-9 pr-3 py-2 rounded-md bg-zinc-900 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-700"
              />
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-[#ff4400] text-white shadow-sm'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
              }`}
            >
              All Categories
            </button>
            {TOOL_CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-[#ff4400] text-white shadow-sm'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                }`}
              >
                {cat.title} ({cat.toolCount})
              </button>
            ))}
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredTools.slice(0, 32).map(tool => (
              <ToolCard
                key={tool.id}
                tool={tool}
                isFavorite={favorites.includes(tool.id)}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
