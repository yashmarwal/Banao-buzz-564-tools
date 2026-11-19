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
import { ToolItem, ToolErrorDetails } from '@banao/shared-types';
import { ALL_TOOLS, TOOL_CATEGORIES, searchTools } from '@banao/tool-registry';
import { executeTool, parseToolError, getSampleInputsForTool } from '@banao/tool-engines';
import { useAuth } from '@/context/AuthContext';
import { AnimatedToolIcon } from '@/components/AnimatedToolIcon';
import { BanaoBuzzLogo } from '@/components/BanaoBuzzLogo';
import { ToolErrorState } from '@/components/ToolErrorState';
import { InteractiveToolInputs } from '../InteractiveToolInputs';
import { 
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
}

export function MobileNativeShell({ initialTool }: MobileNativeShellProps) {
  const { usageMetrics = [], recordToolUsage } = useAuth();
  
  // 4 Primary Tabs: 'tools' | 'search' | 'recents' | 'starred'
  const [activeTab, setActiveTab] = useState<'tools' | 'search' | 'recents' | 'starred'>('tools');
  const [quickDropOpen, setQuickDropOpen] = useState(false);
  
  // Active tool & execution state
  const [selectedTool, setSelectedTool] = useState<ToolItem>(initialTool || ALL_TOOLS[0]);
  const [viewMode, setViewMode] = useState<'input' | 'output'>('input');
  const [inputs, setInputs] = useState<Record<string, any>>({
    input: (initialTool || ALL_TOOLS[0]).inputs[0]?.defaultValue || ''
  });
  const [output, setOutput] = useState<any>(null);
  const [errorDetails, setErrorDetails] = useState<ToolErrorDetails | null>(null);
  const [executing, setExecuting] = useState(false);
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [starredIds, setStarredIds] = useState<string[]>([]);
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);

  useEffect(() => {
    const defaultSample = getSampleInputsForTool(selectedTool);
    setInputs({
      ...defaultSample,
      input: defaultSample.input !== undefined ? defaultSample.input : (selectedTool.inputs[0]?.defaultValue || '')
    });
    setOutput(null);
    setErrorDetails(null);
    setExecutionTime(null);
    setViewMode('input');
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
              {selectedCategory === 'all' ? 'All' : selectedCategory}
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
                  ) : (selectedTool.slug.includes('youtube') || selectedTool.slug.includes('thumbnail')) && output?.thumbnails ? (
                    <YouTubeThumbnailViewer data={output} />
                  ) : (selectedTool.slug.includes('color') || selectedTool.slug.includes('palette') || selectedTool.slug.includes('hex')) && output?.hex && output?.analogous ? (
                    <ColorPaletteViewer data={output} />
                  ) : (selectedTool.slug.includes('invoice') || selectedTool.slug.includes('receipt') || selectedTool.slug.includes('pay-stub') || selectedTool.slug.includes('gst')) && output?.items && output?.seller ? (
                    <InvoiceViewer data={output} />
                  ) : (selectedTool.slug.includes('qr-code') || selectedTool.slug.includes('qr-generator')) && output?.dataUrl ? (
                    <QRCodeViewer data={output} />
                  ) : (selectedTool.slug.includes('countdown-timer')) && output?.durationSeconds ? (
                    <CountdownTimerViewer data={output} />
                  ) : (selectedTool.slug.includes('pomodoro') || selectedTool.slug.includes('focus-timer')) && output?.workDurationSeconds ? (
                    <PomodoroTimerViewer data={output} />
                  ) : (selectedTool.slug.includes('jwt')) && (output?.header || output?.payload) ? (
                    <JWTViewer data={output} />
                  ) : (selectedTool.slug.includes('contrast')) && output?.ratioString ? (
                    <ContrastViewer data={output} />
                  ) : (selectedTool.slug.includes('aspect-ratio')) && output?.ratioString && output?.gcd ? (
                    <AspectRatioViewer data={output} />
                  ) : (selectedTool.slug.includes('email-signature')) && output?.htmlSignature ? (
                    <EmailSignatureViewer data={output} />
                  ) : (selectedTool.slug.includes('pdf-merger')) && output?.dataUrl ? (
                    <PDFMergerViewer data={output} />
                  ) : (selectedTool.slug.includes('markdown') || selectedTool.slug.includes('md-to-html')) && output?.html ? (
                    <MarkdownViewer data={output} />
                  ) : (selectedTool.slug.includes('regex')) && output?.matches ? (
                    <RegexViewer data={output} />
                  ) : (selectedTool.slug.includes('timestamp') || selectedTool.slug.includes('epoch')) && output?.iso8601 ? (
                    <TimestampViewer data={output} />
                  ) : (selectedTool.slug.includes('discount') || selectedTool.slug.includes('tip') || selectedTool.slug.includes('bill-split')) && output?.totalBillFormatted ? (
                    <DiscountTipViewer data={output} />
                  ) : (selectedTool.slug.includes('storage') || selectedTool.slug.includes('byte') || selectedTool.slug.includes('yaml') || output?.yaml || output?.binaryUnits) ? (
                    <DataConverterViewer data={output} />
                  ) : (
                    <div className="space-y-3">
                      {typeof output === 'object' && !Array.isArray(output) && (
                        <div className="grid grid-cols-2 gap-2">
                          {Object.entries(output)
                            .filter(([key, val]) => typeof val === 'string' || typeof val === 'number')
                            .slice(0, 4)
                            .map(([key, val]) => (
                              <div key={key} className="p-2.5 rounded-lg border border-[#E2E5EB] bg-[#F8F9FA]">
                                <span className="text-[10px] font-mono uppercase text-[#6B7280] block truncate">
                                  {key.replace(/([A-Z])/g, ' $1')}
                                </span>
                                <span className="text-xs font-bold font-mono text-[#111827] block truncate mt-0.5">
                                  {String(val)}
                                </span>
                              </div>
                            ))}
                        </div>
                      )}
                      <pre className="max-h-60 p-3 rounded-lg border border-[#E2E5EB] bg-[#F8F9FA] text-xs font-mono text-[#111827] overflow-auto select-text leading-relaxed">
                        {typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output)}
                      </pre>
                    </div>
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
                  <span className="font-mono text-[10px] text-[#6B7280]">584 tools</span>
                </button>
                {TOOL_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelectedCategory(cat.title);
                      setCategoryPickerOpen(false);
                      const firstInCat = ALL_TOOLS.find(t => t.categoryId === cat.id);
                      if (firstInCat) setSelectedTool(firstInCat);
                    }}
                    className={`w-full p-3 rounded-xl border text-xs font-semibold flex items-center justify-between text-left ${
                      selectedCategory === cat.title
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
