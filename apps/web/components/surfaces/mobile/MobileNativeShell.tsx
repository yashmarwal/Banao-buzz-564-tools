'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Grid, Plus, Search, Camera, Upload, 
  Clipboard, X, Play, Copy, ArrowRight, Check, Share2, 
  ArrowLeft, Star, Clock, ShieldCheck, Download,
  Sliders, RefreshCw, Sparkles, Filter
} from 'lucide-react';
import { ToolItem, ToolErrorDetails, ToolCategory } from '@banao/shared-types';
import { ALL_TOOLS, READY_TOOLS, TOTAL_READY_TOOLS_COUNT, TOOL_CATEGORIES, ACTIVE_CATEGORIES, searchTools } from '@banao/tool-registry';
import { executeTool, parseToolError, getSampleInputsForTool } from '@banao/tool-engines';
import { useAuth } from '@/context/AuthContext';
import { AnimatedToolIcon } from '@/components/AnimatedToolIcon';
import { BanaoBuzzLogo } from '@/components/BanaoBuzzLogo';
import { ToolErrorState } from '@/components/ToolErrorState';
import { InteractiveToolInputs } from '../InteractiveToolInputs';
import { 
  UniversalHumanResultViewer,
  YouTubeThumbnailViewer, 
  ColorPaletteViewer, 
  InvoiceViewer, 
  QRCodeViewer, 
  PomodoroTimerViewer,
  JWTViewer,
  ContrastViewer,
  AspectRatioViewer,
  EmailSignatureViewer,
  PDFMergerViewer,
  MarkdownViewer,
  RegexViewer,
  TimestampViewer,
  DiscountTipViewer,
  DataConverterViewer,
  CountdownTimerViewer
} from '../InteractiveToolViewers';

interface MobileNativeShellProps {
  initialTool?: ToolItem;
  initialCategory?: string;
}

export function MobileNativeShell({ initialTool, initialCategory }: MobileNativeShellProps) {
  const { usageMetrics = [], recordToolUsage } = useAuth();
  
  // 4 Primary Tabs: 'tools' | 'search' | 'recents' | 'starred'
  const [activeTab, setActiveTab] = useState<'tools' | 'search' | 'recents' | 'starred'>('tools');
  const [quickDropOpen, setQuickDropOpen] = useState(false);
  
  // Active tool & execution state
  const [selectedTool, setSelectedTool] = useState<ToolItem>(initialTool || READY_TOOLS[0]);
  const [viewMode, setViewMode] = useState<'input' | 'output'>('input');
  const [inputs, setInputs] = useState<Record<string, any>>({
    input: (initialTool || READY_TOOLS[0]).inputs[0]?.defaultValue || ''
  });
  const [output, setOutput] = useState<any>(null);
  const [errorDetails, setErrorDetails] = useState<ToolErrorDetails | null>(null);
  const [executing, setExecuting] = useState(false);
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'all');
  const [starredIds, setStarredIds] = useState<string[]>([]);
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);

  // Sync selectedTool and selectedCategory when URL props change
  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
    }
    if (initialTool && initialTool.id !== selectedTool.id) {
      setSelectedTool(initialTool);
    }
  }, [initialTool, initialCategory, selectedTool.id]);

  useEffect(() => {
    const defaultSample = getSampleInputsForTool(selectedTool);
    setInputs({
      ...defaultSample,
      input: defaultSample.input !== undefined ? defaultSample.input : (selectedTool.inputs[0]?.defaultValue || '')
    });
    if (selectedTool.slug === 'countdown-timer-with-alarm-presets' || selectedTool.slug === 'countdown-timer') {
      setOutput({
        durationMinutes: 5,
        durationSeconds: 300,
        formattedTarget: '05:00',
        alarmSound: 'chime',
        autoLoop: false,
        status: 'Ready',
        presets: [
          { label: '1m', minutes: 1, desc: 'Quick Check' },
          { label: '3m', minutes: 3, desc: 'Tea / Boiling' },
          { label: '5m', minutes: 5, desc: 'Quick Break' },
          { label: '10m', minutes: 10, desc: 'Standup' },
          { label: '15m', minutes: 15, desc: 'Break' },
          { label: '25m', minutes: 25, desc: 'Pomodoro' },
          { label: '30m', minutes: 30, desc: 'Meeting' },
          { label: '45m', minutes: 45, desc: 'Deep Work' },
          { label: '60m', minutes: 60, desc: '1 Hour' }
        ]
      });
      setViewMode('output');
    } else if (selectedTool.slug === 'pomodoro-focus-timer' || selectedTool.slug === 'pomodoro-timer') {
      setOutput({
        workDurationSeconds: 1500,
        breakDurationSeconds: 300,
        longBreakDurationSeconds: 900,
        cycles: 4
      });
      setViewMode('output');
    } else {
      setOutput(null);
      setViewMode('input');
    }
    setErrorDetails(null);
    setExecutionTime(null);
  }, [selectedTool]);

  const handleExecute = async () => {
    setExecuting(true);
    setErrorDetails(null);
    try {
      const res = await executeTool(selectedTool, inputs);
      if (res.success) {
        setOutput(res.data);
        setErrorDetails(null);
        setExecutionTime(res.executionTimeMs || 0);
        setViewMode('output');
        await recordToolUsage(selectedTool.id, selectedTool.categoryId);
      } else {
        const errDet = res.errorDetails || parseToolError(res.error, selectedTool, inputs);
        setErrorDetails(errDet);
        setOutput({ error: res.error });
        setViewMode('output');
      }
    } catch (e: any) {
      const errDet = parseToolError(e, selectedTool, inputs);
      setErrorDetails(errDet);
      setOutput({ error: e.message });
      setViewMode('output');
    } finally {
      setExecuting(false);
    }
  };

  const handleCopy = () => {
    if (!output) return;
    const text = typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output);
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (navigator.share && output) {
      try {
        await navigator.share({
          title: selectedTool.title,
          text: typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output)
        });
      } catch (err) {
        handleCopy();
      }
    } else {
      handleCopy();
    }
  };

  const toggleStar = (toolId: string) => {
    setStarredIds(prev => 
      prev.includes(toolId) ? prev.filter(id => id !== toolId) : [...prev, toolId]
    );
  };

  const filteredTools = searchTools(searchQuery, selectedCategory);

  return (
    <div className="flex flex-col h-[100dvh] w-screen overflow-hidden bg-[#F6F7F9] text-[#111827] select-none font-sans">
      {/* Top Mobile Bar with Safe Inset */}
      <header className="h-14 pt-safe border-b border-[#E2E5EB] bg-white px-4 flex items-center justify-between shrink-0 shadow-enterprise z-30">
        <Link href="/" className="flex items-center">
          <BanaoBuzzLogo size="sm" showText={true} />
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setCategoryPickerOpen(true)}
            className="p-1.5 rounded-md border border-[#E2E5EB] bg-[#F8F9FA] text-xs font-semibold text-[#4B5563] flex items-center gap-1 active:scale-95"
          >
            <Filter className="w-3.5 h-3.5 text-[#0F62FE]" />
            <span className="text-[11px] truncate max-w-[80px]">
              {selectedCategory === 'all' ? 'All' : (TOOL_CATEGORIES.find((c: ToolCategory) => c.id === selectedCategory)?.title || selectedCategory)}
            </span>
          </button>

          <div className="flex items-center gap-1 text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
            <span>LOCAL</span>
          </div>
        </div>
      </header>

      {/* Main Dynamic View Surface */}
      <main className="flex-1 overflow-y-auto pb-32">
        {/* ============================================================ */}
        {/* TAB 1: TOOLS (Interactive Form + Instant Results) */}
        {/* ============================================================ */}
        {activeTab === 'tools' && (
          <div className="p-4 space-y-4">
            {/* Category Filter Pills / Switcher Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar -mx-4 px-4">
              {ALL_TOOLS.filter(t => selectedTool.categoryId ? t.categoryId === selectedTool.categoryId : true).slice(0, 15).map(tool => (
                <button
                  key={tool.id}
                  onClick={() => {
                    setSelectedTool(tool);
                    setInputs(getSampleInputsForTool(tool));
                    setOutput(null);
                    setErrorDetails(null);
                    setViewMode('input');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap border shrink-0 transition-all ${
                    tool.id === selectedTool.id
                      ? 'bg-[#0F62FE] text-white border-[#0F62FE] shadow-xs'
                      : 'bg-white text-[#4B5563] border-[#E2E5EB] hover:border-[#CBD5E1]'
                  }`}
                >
                  {tool.title}
                </button>
              ))}
            </div>

            {/* Active Tool Meta Header */}
            <div className="p-3.5 bg-white rounded-xl border border-[#E2E5EB] flex items-center justify-between shadow-enterprise">
              <div className="flex items-center gap-3 min-w-0">
                <AnimatedToolIcon categoryId={selectedTool.categoryId} category={selectedTool.category} size="sm" isProcessing={executing} />
                <div className="min-w-0">
                  <h2 className="text-xs font-bold text-[#111827] truncate">{selectedTool.title}</h2>
                  <div className="flex items-center gap-1 text-[10px] font-mono text-[#6B7280]">
                    <span>{selectedTool.category}</span>
                    <span>&bull;</span>
                    <span className="text-emerald-700 font-bold">0B Cloud</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => toggleStar(selectedTool.id)}
                  className="p-2 text-gray-400 hover:text-amber-500 active:scale-95 transition-transform"
                >
                  <Star className={`w-4 h-4 ${starredIds.includes(selectedTool.id) ? 'fill-amber-400 text-amber-500' : ''}`} />
                </button>
              </div>
            </div>

            {/* View Switching (Input vs Output) */}
            <div className="flex items-center p-1 bg-white rounded-xl border border-[#E2E5EB] shadow-xs">
              <button
                onClick={() => setViewMode('input')}
                className={`flex-1 py-2 text-xs font-bold font-mono rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  viewMode === 'input' 
                    ? 'bg-[#0F62FE] text-white shadow-xs' 
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Input Parameters</span>
              </button>
              <button
                onClick={() => setViewMode('output')}
                disabled={!output && !errorDetails}
                className={`flex-1 py-2 text-xs font-bold font-mono rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  viewMode === 'output' 
                    ? 'bg-[#0F62FE] text-white shadow-xs' 
                    : output || errorDetails
                    ? 'text-[#111827] font-semibold'
                    : 'text-[#CBD5E1] cursor-not-allowed'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>Computed Canvas {output ? '✓' : ''}</span>
              </button>
            </div>

            {/* Form Surface: Input Parameters */}
            {viewMode === 'input' && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <div className="p-4 bg-white rounded-xl border border-[#E2E5EB] shadow-enterprise space-y-3">
                  <InteractiveToolInputs
                    key={selectedTool.slug}
                    tool={selectedTool}
                    inputs={inputs}
                    setInputs={setInputs}
                  />
                </div>
              </motion.div>
            )}

            {/* Result Surface: Visual Output Canvas */}
            {viewMode === 'output' && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <div className="p-4 bg-white rounded-xl border border-[#E2E5EB] shadow-enterprise space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-[#E2E5EB]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                      <span className="text-xs font-bold text-[#111827] font-mono">Execution Result</span>
                    </div>
                    {executionTime !== null && (
                      <span className="text-[10px] font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                        {executionTime}ms &bull; 100% RAM
                      </span>
                    )}
                  </div>

                  {output === null && !errorDetails ? (
                    <p className="text-xs text-[#9CA3AF] py-8 text-center font-mono">No output computed yet.</p>
                  ) : errorDetails ? (
                    <ToolErrorState
                      error={errorDetails}
                      onLoadSample={(sample) => {
                        setInputs(prev => ({ ...prev, ...sample }));
                        setErrorDetails(null);
                        setOutput(null);
                        setViewMode('input');
                      }}
                      onReset={() => {
                        setInputs({ input: '' });
                        setErrorDetails(null);
                        setOutput(null);
                        setViewMode('input');
                      }}
                      toolName={selectedTool.title}
                    />
                  ) : typeof output === 'object' && output.error ? (
                    <ToolErrorState
                      error={parseToolError(output.error, selectedTool, inputs)}
                      onLoadSample={(sample) => {
                        setInputs(prev => ({ ...prev, ...sample }));
                        setErrorDetails(null);
                        setOutput(null);
                        setViewMode('input');
                      }}
                      onReset={() => {
                        setInputs({ input: '' });
                        setErrorDetails(null);
                        setOutput(null);
                        setViewMode('input');
                      }}
                      toolName={selectedTool.title}
                    />
                  ) : (
                    <UniversalHumanResultViewer key={selectedTool.slug} tool={selectedTool} output={output} />
                  )}

                  {/* Output Action Bar */}
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <button
                      onClick={handleCopy}
                      disabled={!output}
                      className="h-11 rounded-xl border border-[#E2E5EB] bg-white text-xs font-semibold text-[#4B5563] flex items-center justify-center gap-1.5 shadow-xs active:scale-[0.98] transition-transform"
                    >
                      {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      onClick={handleShare}
                      disabled={!output}
                      className="h-11 rounded-xl bg-[#0F62FE] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-enterprise active:scale-[0.98] transition-transform"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>Share</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: SEARCH */}
        {/* ============================================================ */}
        {activeTab === 'search' && (
          <div className="p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 584 enterprise tools..."
                className="w-full pl-9 pr-3 h-12 rounded-xl border border-[#E2E5EB] bg-white text-xs text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#0F62FE] shadow-enterprise"
              />
            </div>

            <div className="space-y-1.5 pt-2">
              {filteredTools.slice(0, 30).map((tool) => (
                <button
                  key={tool.id}
                  onClick={() => {
                    setSelectedTool(tool);
                    setActiveTab('tools');
                    setViewMode('input');
                  }}
                  className="w-full p-3 rounded-xl border border-[#E2E5EB] bg-white flex items-center gap-3 text-left shadow-xs active:scale-[0.98] transition-transform"
                >
                  <AnimatedToolIcon categoryId={tool.categoryId} category={tool.category} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#111827] truncate">{tool.title}</div>
                    <div className="text-[10px] font-mono text-[#6B7280]">{tool.category}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: RECENTS */}
        {/* ============================================================ */}
        {activeTab === 'recents' && (
          <div className="p-4 space-y-3">
            <div className="text-xs font-mono uppercase tracking-wider text-[#6B7280]">
              Recently Used Utilities
            </div>
            {usageMetrics.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-xl border border-[#E2E5EB] text-xs text-[#6B7280]">
                No recently used tools in this session.
              </div>
            ) : (
              usageMetrics.map((m) => {
                const tool = ALL_TOOLS.find(t => t.id === m.toolId);
                if (!tool) return null;
                return (
                  <button
                    key={tool.id}
                    onClick={() => {
                      setSelectedTool(tool);
                      setActiveTab('tools');
                      setViewMode('input');
                    }}
                    className="w-full p-3.5 rounded-xl border border-[#E2E5EB] bg-white flex items-center justify-between text-left shadow-xs active:scale-[0.98] transition-transform"
                  >
                    <div className="flex items-center gap-3 truncate">
                      <AnimatedToolIcon categoryId={tool.categoryId} category={tool.category} size="sm" />
                      <div className="truncate">
                        <div className="text-xs font-bold text-[#111827] truncate">{tool.title}</div>
                        <div className="text-[10px] font-mono text-[#6B7280]">{tool.category}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-[#0F62FE] bg-[#EDF5FF] px-2 py-0.5 rounded font-bold">
                      {m.usageCount} uses
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: STARRED */}
        {/* ============================================================ */}
        {activeTab === 'starred' && (
          <div className="p-4 space-y-3">
            <div className="text-xs font-mono uppercase tracking-wider text-[#6B7280]">
              Starred Utilities ({starredIds.length})
            </div>
            {starredIds.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-xl border border-[#E2E5EB] text-xs text-[#6B7280]">
                Tap the star icon on any tool for instant 1-tap mobile access.
              </div>
            ) : (
              starredIds.map((id) => {
                const tool = ALL_TOOLS.find(t => t.id === id);
                if (!tool) return null;
                return (
                  <button
                    key={tool.id}
                    onClick={() => {
                      setSelectedTool(tool);
                      setActiveTab('tools');
                      setViewMode('input');
                    }}
                    className="w-full p-3.5 rounded-xl border border-[#E2E5EB] bg-white flex items-center gap-3 text-left shadow-xs active:scale-[0.98] transition-transform"
                  >
                    <AnimatedToolIcon categoryId={tool.categoryId} category={tool.category} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#111827] truncate">{tool.title}</div>
                      <div className="text-[10px] font-mono text-[#6B7280]">{tool.category}</div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </main>

      {/* ============================================================ */}
      {/* STICKY BOTTOM ACTION BAR (When on Tools tab & Input mode) */}
      {/* ============================================================ */}
      {activeTab === 'tools' && viewMode === 'input' && (
        <div className="fixed bottom-[calc(60px+env(safe-area-inset-bottom,0px))] left-0 right-0 p-3 bg-white/95 backdrop-blur-md border-t border-[#E2E5EB] z-30 shadow-enterprise-lg flex items-center gap-2">
          <button
            onClick={handleExecute}
            disabled={executing}
            className="h-12 flex-1 rounded-xl bg-[#0F62FE] hover:bg-[#0043CE] text-white font-bold text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-2 shadow-enterprise active:scale-[0.98] transition-transform disabled:opacity-50"
          >
            {executing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-white" />
                <span>Computing in Client RAM...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" />
                <span>Run Tool / Compute Result</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* ============================================================ */}
      {/* NATIVE MOBILE BOTTOM NAVIGATION BAR (Safe-area compliant) */}
      {/* ============================================================ */}
      <nav className="h-[calc(60px+env(safe-area-inset-bottom,0px))] pb-[env(safe-area-inset-bottom,0px)] border-t border-[#E2E5EB] bg-white flex items-center justify-around fixed bottom-0 left-0 right-0 z-40 shadow-enterprise-lg px-2">
        <button
          onClick={() => setActiveTab('tools')}
          className={`flex-1 h-12 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors active:scale-95 ${
            activeTab === 'tools' ? 'text-[#0F62FE] font-bold' : 'text-[#6B7280]'
          }`}
        >
          <Grid className="w-5 h-5" />
          <span>Tools</span>
        </button>

        <button
          onClick={() => setActiveTab('search')}
          className={`flex-1 h-12 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors active:scale-95 ${
            activeTab === 'search' ? 'text-[#0F62FE] font-bold' : 'text-[#6B7280]'
          }`}
        >
          <Search className="w-5 h-5" />
          <span>Search</span>
        </button>

        {/* Center Quick Ingestion Action Button */}
        <button
          onClick={() => setQuickDropOpen(true)}
          className="w-12 h-12 rounded-full bg-[#0F62FE] text-white flex items-center justify-center -translate-y-3 shadow-lg active:scale-90 transition-transform"
          title="Quick Ingestion"
        >
          <Plus className="w-6 h-6" />
        </button>

        <button
          onClick={() => setActiveTab('recents')}
          className={`flex-1 h-12 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors active:scale-95 ${
            activeTab === 'recents' ? 'text-[#0F62FE] font-bold' : 'text-[#6B7280]'
          }`}
        >
          <Clock className="w-5 h-5" />
          <span>Recents</span>
        </button>

        <button
          onClick={() => setActiveTab('starred')}
          className={`flex-1 h-12 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors active:scale-95 ${
            activeTab === 'starred' ? 'text-[#0F62FE] font-bold' : 'text-[#6B7280]'
          }`}
        >
          <Star className="w-5 h-5" />
          <span>Starred</span>
        </button>
      </nav>

      {/* ============================================================ */}
      {/* CATEGORY PICKER BOTTOM SHEET */}
      {/* ============================================================ */}
      <AnimatePresence>
        {categoryPickerOpen && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 350 }}
              className="p-5 max-h-[75vh] flex flex-col rounded-t-2xl border-t border-[#E2E5EB] bg-white space-y-3 pb-[calc(env(safe-area-inset-bottom,0px)+16px)]"
            >
              <div className="flex items-center justify-between pb-2 border-b border-[#E2E5EB]">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#111827]">
                  Browse Categories (28)
                </span>
                <button onClick={() => setCategoryPickerOpen(false)} className="p-1 text-[#6B7280]">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-y-auto space-y-1.5 flex-1 pr-1">
                <button
                  onClick={() => {
                    setSelectedCategory('all');
                    setCategoryPickerOpen(false);
                  }}
                  className={`w-full p-3 rounded-xl border text-xs font-semibold flex items-center justify-between text-left ${
                    selectedCategory === 'all'
                      ? 'border-[#0F62FE] bg-[#EDF5FF] text-[#0F62FE]'
                      : 'border-[#E2E5EB] bg-white text-[#111827]'
                  }`}
                >
                  <span>All Categories</span>
                  <span className="font-mono text-[10px] text-[#6B7280]">{TOTAL_READY_TOOLS_COUNT} tools</span>
                </button>
                {TOOL_CATEGORIES.map((cat: ToolCategory) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setCategoryPickerOpen(false);
                      const firstInCat = ALL_TOOLS.find(t => t.categoryId === cat.id);
                      if (firstInCat) setSelectedTool(firstInCat);
                    }}
                    className={`w-full p-3 rounded-xl border text-xs font-semibold flex items-center justify-between text-left ${
                      selectedCategory === cat.id
                        ? 'border-[#0F62FE] bg-[#EDF5FF] text-[#0F62FE]'
                        : 'border-[#E2E5EB] bg-white text-[#111827]'
                    }`}
                  >
                    <span>{cat.title}</span>
                    <span className="font-mono text-[10px] text-[#6B7280]">{cat.toolCount ? `${cat.toolCount} tools` : ''}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ============================================================ */}
      {/* SPRING-ANIMATED QUICK DROP BOTTOM SHEET */}
      {/* ============================================================ */}
      <AnimatePresence>
        {quickDropOpen && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 350 }}
              className="p-6 rounded-t-2xl border-t border-[#E2E5EB] bg-white space-y-4 pb-[calc(env(safe-area-inset-bottom,0px)+16px)]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#6B7280]">Quick Ingestion</span>
                <button onClick={() => setQuickDropOpen(false)} className="p-1 text-[#6B7280]">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <button
                  onClick={() => {
                    const ocrTool = ALL_TOOLS.find(t => t.id.includes('ocr') || t.title.toLowerCase().includes('ocr'));
                    if (ocrTool) setSelectedTool(ocrTool);
                    setQuickDropOpen(false);
                    setActiveTab('tools');
                    setViewMode('input');
                  }}
                  className="h-24 p-3 rounded-xl border border-[#E2E5EB] bg-[#F8F9FA] flex flex-col items-center justify-center gap-2 text-center active:scale-95"
                >
                  <Camera className="w-6 h-6 text-[#0F62FE]" />
                  <span className="text-xs font-semibold text-[#111827]">Scan OCR</span>
                </button>

                <button
                  onClick={() => {
                    setQuickDropOpen(false);
                    setActiveTab('tools');
                    setViewMode('input');
                  }}
                  className="h-24 p-3 rounded-xl border border-[#E2E5EB] bg-[#F8F9FA] flex flex-col items-center justify-center gap-2 text-center active:scale-95"
                >
                  <Upload className="w-6 h-6 text-emerald-600" />
                  <span className="text-xs font-semibold text-[#111827]">Pick File</span>
                </button>

                <button
                  onClick={async () => {
                    try {
                      const text = await navigator.clipboard.readText();
                      setInputs({ input: text });
                      setQuickDropOpen(false);
                      setActiveTab('tools');
                      setViewMode('input');
                    } catch (e) {
                      setQuickDropOpen(false);
                    }
                  }}
                  className="h-24 p-3 rounded-xl border border-[#E2E5EB] bg-[#F8F9FA] flex flex-col items-center justify-center gap-2 text-center active:scale-95"
                >
                  <Clipboard className="w-6 h-6 text-[#6D28D9]" />
                  <span className="text-xs font-semibold text-[#111827]">Paste Clip</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default MobileNativeShell;
