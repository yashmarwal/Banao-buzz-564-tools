'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Home, Grid, Plus, Search, User, Camera, Upload, 
  Clipboard, X, Play, Copy, ArrowRight, Check, Share2, 
  ArrowLeft, Star, Clock, Settings, ShieldCheck, Download,
  Sliders, RefreshCw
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
  PDFMergerViewer
} from '../InteractiveToolViewers';

interface MobileNativeShellProps {
  initialTool?: ToolItem;
}

export function MobileNativeShell({ initialTool }: MobileNativeShellProps) {
  const { user, usageMetrics = [], recordToolUsage } = useAuth();
  
  // 5 Tabs: 'tools' | 'search' | 'recents' | 'starred' | 'settings'
  const [activeTab, setActiveTab] = useState<'tools' | 'search' | 'recents' | 'starred' | 'settings'>('tools');
  const [quickDropOpen, setQuickDropOpen] = useState(false);
  
  // Active tool & step runner (Step 1: Input -> Step 2: Process -> Step 3: Result)
  const [selectedTool, setSelectedTool] = useState<ToolItem>(initialTool || ALL_TOOLS[0]);
  const [step, setStep] = useState<1 | 2 | 3>(1);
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

  useEffect(() => {
    const defaultSample = getSampleInputsForTool(selectedTool);
    setInputs({
      ...defaultSample,
      input: defaultSample.input !== undefined ? defaultSample.input : (selectedTool.inputs[0]?.defaultValue || '')
    });
    setOutput(null);
    setErrorDetails(null);
    setExecutionTime(null);
    setStep(1);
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
        setStep(3); // Auto-advance to result step
        await recordToolUsage(selectedTool.id, selectedTool.categoryId);
      } else {
        const errDet = res.errorDetails || parseToolError(res.error, selectedTool, inputs);
        setErrorDetails(errDet);
        setOutput({ error: res.error });
        setStep(3);
      }
    } catch (e: any) {
      const errDet = parseToolError(e, selectedTool, inputs);
      setErrorDetails(errDet);
      setOutput({ error: e.message });
      setStep(3);
    } finally {
      setExecuting(false);
    }
  };

  const handleCopy = () => {
    if (!output) return;
    const text = typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output);
    navigator.clipboard.writeText(text);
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
      {/* Top Mobile Bar */}
      <header className="h-14 border-b border-[#E2E5EB] bg-white px-4 flex items-center justify-between shrink-0 shadow-enterprise z-30">
        <Link href="/" className="flex items-center">
          <BanaoBuzzLogo size="sm" showText={true} />
        </Link>

        <div className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
          <span>100% LOCAL</span>
        </div>
      </header>

      {/* Main Dynamic View Surface */}
      <main className="flex-1 overflow-y-auto pb-24">
        {/* ============================================================ */}
        {/* TAB 1: TOOLS (Category Grid + Active 3-Step Runner) */}
        {/* ============================================================ */}
        {activeTab === 'tools' && (
          <div className="p-4 space-y-4">
            {/* 3-Step Indicator */}
            <div className="flex items-center justify-between px-3 py-2 bg-white rounded-lg border border-[#E2E5EB] text-xs font-mono text-[#6B7280]">
              <button 
                onClick={() => setStep(1)}
                className={`flex items-center gap-1 ${step === 1 ? 'text-[#0F62FE] font-bold' : ''}`}
              >
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${step === 1 ? 'bg-[#0F62FE] text-white' : 'bg-gray-100'}`}>1</span>
                <span>Input</span>
              </button>
              <span className="text-[#CBD5E1]">&rarr;</span>
              <button 
                onClick={() => setStep(2)}
                className={`flex items-center gap-1 ${step === 2 ? 'text-[#0F62FE] font-bold' : ''}`}
              >
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${step === 2 ? 'bg-[#0F62FE] text-white' : 'bg-gray-100'}`}>2</span>
                <span>Configure</span>
              </button>
              <span className="text-[#CBD5E1]">&rarr;</span>
              <button 
                onClick={() => setStep(3)}
                className={`flex items-center gap-1 ${step === 3 ? 'text-[#0F62FE] font-bold' : ''}`}
              >
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${step === 3 ? 'bg-emerald-600 text-white' : 'bg-gray-100'}`}>3</span>
                <span>Output</span>
              </button>
            </div>

            {/* Active Tool Header Card */}
            <div className="p-3 bg-white rounded-lg border border-[#E2E5EB] flex items-center justify-between shadow-enterprise">
              <div className="flex items-center gap-2.5">
                <AnimatedToolIcon categoryId={selectedTool.categoryId} category={selectedTool.category} size="sm" isProcessing={executing} />
                <div className="min-w-0">
                  <h2 className="text-xs font-bold text-[#111827] truncate">{selectedTool.title}</h2>
                  <span className="text-[10px] font-mono text-[#6B7280]">{selectedTool.category}</span>
                </div>
              </div>
              <button
                onClick={() => toggleStar(selectedTool.id)}
                className="p-1.5 text-gray-400 hover:text-amber-500 transition-colors"
              >
                <Star className={`w-4 h-4 ${starredIds.includes(selectedTool.id) ? 'fill-amber-400 text-amber-500' : ''}`} />
              </button>
            </div>

            {/* Slide Transitions between Step 1, 2, 3 */}
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  className="space-y-3"
                >
                  <div className="p-4 bg-white rounded-xl border border-[#E2E5EB] shadow-enterprise space-y-3">
                    <InteractiveToolInputs
                      tool={selectedTool}
                      inputs={inputs}
                      setInputs={setInputs}
                    />
                  </div>

                  <button
                    onClick={() => setStep(2)}
                    className="w-full py-3 rounded-lg bg-[#0F62FE] hover:bg-[#0043CE] text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    <span>Proceed to Configuration</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  className="space-y-3"
                >
                  <div className="p-4 bg-white rounded-xl border border-[#E2E5EB] shadow-enterprise space-y-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]">
                      <Sliders className="w-4 h-4 text-[#0F62FE]" />
                      <span>Execution Parameters</span>
                    </div>
                    <div className="text-xs text-[#4B5563] space-y-2">
                      <div className="flex items-center justify-between p-2.5 rounded-md bg-[#F8F9FA] border border-[#E2E5EB]">
                        <span>Engine Mode</span>
                        <span className="font-mono text-[#111827] font-semibold">Client V8 / WASM</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded-md bg-[#F8F9FA] border border-[#E2E5EB]">
                        <span>Cloud Transmission</span>
                        <span className="font-mono text-emerald-600 font-semibold">0 Bytes</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded-md bg-[#F8F9FA] border border-[#E2E5EB]">
                        <span>Input Length</span>
                        <span className="font-mono text-[#111827] font-semibold">{inputs.input?.length || 0} chars</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setStep(1)}
                      className="px-4 py-3 rounded-lg border border-[#E2E5EB] bg-white text-xs font-medium text-[#4B5563]"
                    >
                      Back
                    </button>
                    <button
                      onClick={handleExecute}
                      disabled={executing}
                      className="flex-1 py-3 rounded-lg bg-[#0F62FE] hover:bg-[#0043CE] text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>{executing ? 'Computing...' : 'Run Tool Locally'}</span>
                    </button>
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  className="space-y-3"
                >
                  <div className="p-4 bg-white rounded-xl border border-[#E2E5EB] shadow-enterprise space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#111827]">Computed Output</span>
                      {executionTime !== null && (
                        <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {executionTime}ms
                        </span>
                      )}
                    </div>

                    {output === null && !errorDetails ? (
                      <p className="text-xs text-[#9CA3AF] py-4 text-center">No output computed yet.</p>
                    ) : errorDetails ? (
                      <ToolErrorState
                        error={errorDetails}
                        onLoadSample={(sample) => {
                          setInputs(prev => ({ ...prev, ...sample }));
                          setErrorDetails(null);
                          setOutput(null);
                          setStep(2); // Go back to inputs to review
                        }}
                        onReset={() => {
                          setInputs({ input: '' });
                          setErrorDetails(null);
                          setOutput(null);
                          setStep(2);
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
                          setStep(2);
                        }}
                        onReset={() => {
                          setInputs({ input: '' });
                          setErrorDetails(null);
                          setOutput(null);
                          setStep(2);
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
                    ) : (selectedTool.slug.includes('pomodoro') || selectedTool.slug.includes('focus-timer') || selectedTool.slug.includes('timer')) && output?.workDurationSeconds ? (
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
                    ) : (
                      <pre className="max-h-60 p-3 rounded-lg border border-[#E2E5EB] bg-[#F8F9FA] text-xs font-mono text-[#111827] overflow-auto select-text leading-relaxed">
                        {typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output)}
                      </pre>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <button
                        onClick={handleCopy}
                        disabled={!output}
                        className="py-2.5 rounded-md border border-[#E2E5EB] bg-white text-xs font-medium text-[#4B5563] flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-transform"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        onClick={handleShare}
                        disabled={!output}
                        className="py-2.5 rounded-md bg-[#0F62FE] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-transform"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share / Export</span>
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => setStep(1)}
                    className="w-full py-2.5 rounded-md border border-[#E2E5EB] bg-white text-xs font-medium text-[#4B5563]"
                  >
                    Run Another Input
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: SEARCH */}
        {/* ============================================================ */}
        {activeTab === 'search' && (
          <div className="p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search all 584 tools..."
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#E2E5EB] bg-white text-xs text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#0F62FE] shadow-enterprise"
              />
            </div>

            <div className="space-y-1.5 pt-2">
              {filteredTools.slice(0, 30).map((tool) => (
                <button
                  key={tool.id}
                  onClick={() => {
                    setSelectedTool(tool);
                    setActiveTab('tools');
                    setStep(1);
                  }}
                  className="w-full p-2.5 rounded-lg border border-[#E2E5EB] bg-white flex items-center gap-2.5 text-left shadow-enterprise active:bg-gray-50 transition-colors"
                >
                  <AnimatedToolIcon categoryId={tool.categoryId} category={tool.category} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#111827] truncate">{tool.title}</div>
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
              Recently Used Tools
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
                      setStep(1);
                    }}
                    className="w-full p-3 rounded-lg border border-[#E2E5EB] bg-white flex items-center justify-between text-left shadow-enterprise"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <AnimatedToolIcon categoryId={tool.categoryId} category={tool.category} size="sm" />
                      <div className="truncate">
                        <div className="text-xs font-semibold text-[#111827] truncate">{tool.title}</div>
                        <div className="text-[10px] font-mono text-[#6B7280]">{tool.category}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-[#0F62FE] bg-[#EDF5FF] px-2 py-0.5 rounded">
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
                Tap the star icon on any tool to save it here for instant one-tap access.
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
                      setStep(1);
                    }}
                    className="w-full p-3 rounded-lg border border-[#E2E5EB] bg-white flex items-center gap-2.5 text-left shadow-enterprise"
                  >
                    <AnimatedToolIcon categoryId={tool.categoryId} category={tool.category} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[#111827] truncate">{tool.title}</div>
                      <div className="text-[10px] font-mono text-[#6B7280]">{tool.category}</div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 5: SETTINGS & PRIVACY */}
        {/* ============================================================ */}
        {activeTab === 'settings' && (
          <div className="p-4 space-y-4 text-xs">
            <div className="p-4 bg-white rounded-xl border border-[#E2E5EB] shadow-enterprise space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <span>Zero-Retention Privacy Guarantee</span>
              </div>
              <p className="text-[#4B5563] leading-relaxed">
                Banao Buzz guarantees that zero files, images, or documents processed on this device are ever transmitted to any external server.
              </p>
            </div>

            <div className="p-4 bg-white rounded-xl border border-[#E2E5EB] shadow-enterprise space-y-2">
              <span className="font-mono uppercase tracking-wider text-[#6B7280] text-[10px] block mb-1">
                PWA &amp; System Telemetry
              </span>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-[#6B7280]">Application Version</span>
                <span className="font-mono font-semibold text-[#111827]">v1.0 Enterprise</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-[#6B7280]">Available Tools</span>
                <span className="font-mono font-semibold text-[#111827]">584</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-gray-100">
                <span className="text-[#6B7280]">Offline Storage</span>
                <span className="font-mono font-semibold text-emerald-600">Active (Service Worker)</span>
              </div>
            </div>

            <Link
              href="/legal/data-guarantee"
              className="block p-3 text-center rounded-lg border border-[#E2E5EB] bg-white font-semibold text-[#0F62FE] shadow-sm"
            >
              Read Legal Data Guarantee
            </Link>
          </div>
        )}
      </main>

      {/* ============================================================ */}
      {/* 5-TAB NATIVE BOTTOM NAVIGATION BAR WITH ACTIVE PILL */}
      {/* ============================================================ */}
      <nav className="h-16 border-t border-[#E2E5EB] bg-white flex items-center justify-around fixed bottom-0 left-0 right-0 z-40 shadow-enterprise-lg px-2">
        <button
          onClick={() => setActiveTab('tools')}
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors relative py-1 px-2.5 rounded-lg ${
            activeTab === 'tools' ? 'text-[#0F62FE] bg-[#EDF5FF]' : 'text-[#6B7280]'
          }`}
        >
          <Grid className="w-5 h-5" />
          <span>Tools</span>
        </button>

        <button
          onClick={() => setActiveTab('search')}
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors relative py-1 px-2.5 rounded-lg ${
            activeTab === 'search' ? 'text-[#0F62FE] bg-[#EDF5FF]' : 'text-[#6B7280]'
          }`}
        >
          <Search className="w-5 h-5" />
          <span>Search</span>
        </button>

        {/* Center Quick Ingestion Action Button */}
        <button
          onClick={() => setQuickDropOpen(true)}
          className="w-12 h-12 rounded-full bg-[#0F62FE] text-white flex items-center justify-center -translate-y-3 shadow-lg active:scale-95 transition-transform"
          title="Quick Ingestion"
        >
          <Plus className="w-6 h-6" />
        </button>

        <button
          onClick={() => setActiveTab('recents')}
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors relative py-1 px-2.5 rounded-lg ${
            activeTab === 'recents' ? 'text-[#0F62FE] bg-[#EDF5FF]' : 'text-[#6B7280]'
          }`}
        >
          <Clock className="w-5 h-5" />
          <span>Recents</span>
        </button>

        <button
          onClick={() => setActiveTab('starred')}
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors relative py-1 px-2.5 rounded-lg ${
            activeTab === 'starred' ? 'text-[#0F62FE] bg-[#EDF5FF]' : 'text-[#6B7280]'
          }`}
        >
          <Star className="w-5 h-5" />
          <span>Starred</span>
        </button>
      </nav>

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
              className="p-6 rounded-t-2xl border-t border-[#E2E5EB] bg-white space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#6B7280]">Quick Ingestion</span>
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
                    setStep(1);
                  }}
                  className="h-24 p-3 rounded-xl border border-[#E2E5EB] bg-[#F8F9FA] flex flex-col items-center justify-center gap-2 text-center"
                >
                  <Camera className="w-6 h-6 text-[#0F62FE]" />
                  <span className="text-xs font-semibold text-[#111827]">Scan OCR</span>
                </button>

                <button
                  onClick={() => {
                    setQuickDropOpen(false);
                    setActiveTab('tools');
                    setStep(1);
                  }}
                  className="h-24 p-3 rounded-xl border border-[#E2E5EB] bg-[#F8F9FA] flex flex-col items-center justify-center gap-2 text-center"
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
                      setStep(1);
                    } catch (e) {
                      setQuickDropOpen(false);
                    }
                  }}
                  className="h-24 p-3 rounded-xl border border-[#E2E5EB] bg-[#F8F9FA] flex flex-col items-center justify-center gap-2 text-center"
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
