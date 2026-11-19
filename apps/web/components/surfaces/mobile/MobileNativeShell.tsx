'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Home, Grid, Plus, Search, User, Camera, Upload, 
  Clipboard, X, Play, Copy, ArrowRight, Check, Share2, ArrowLeft 
} from 'lucide-react';
import { ToolItem } from '@banao/shared-types';
import { ALL_TOOLS, TOOL_CATEGORIES, searchTools } from '@banao/tool-registry';
import { executeTool } from '@banao/tool-engines';
import { useAuth } from '@/context/AuthContext';
import { AnimatedToolIcon } from '@/components/AnimatedToolIcon';

interface MobileNativeShellProps {
  initialTool?: ToolItem;
}

export function MobileNativeShell({ initialTool }: MobileNativeShellProps) {
  const { user, recordToolUsage } = useAuth();
  const [activeTab, setActiveTab] = useState<'home' | 'apps' | 'search' | 'account'>('home');
  const [quickDropOpen, setQuickDropOpen] = useState(false);
  
  // Active tool & step runner (Step 1: Input -> Step 2: Controls -> Step 3: Result)
  const [selectedTool, setSelectedTool] = useState<ToolItem>(initialTool || ALL_TOOLS[0]);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [inputs, setInputs] = useState<Record<string, any>>({
    input: (initialTool || ALL_TOOLS[0]).inputs[0]?.defaultValue || ''
  });
  const [output, setOutput] = useState<any>(null);
  const [executing, setExecuting] = useState(false);
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleExecute = async () => {
    setExecuting(true);
    try {
      const res = await executeTool(selectedTool, inputs);
      if (res.success) {
        setOutput(res.data);
        setExecutionTime(res.executionTimeMs || 0);
        setStep(3); // Auto advance to step 3
        await recordToolUsage(selectedTool.id, selectedTool.categoryId);
      } else {
        setOutput({ error: res.error });
        setStep(3);
      }
    } catch (e: any) {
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

  const filteredTools = searchTools(searchQuery);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#F6F7F9] text-[#111827] select-none font-sans">
      {/* Top Mobile Bar */}
      <header className="h-14 border-b border-[#E2E5EB] bg-white px-4 flex items-center justify-between shrink-0 shadow-enterprise">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-[#0F62FE] text-white font-bold text-xs flex items-center justify-center">
            564
          </div>
          <span className="font-bold text-sm text-[#111827]">Banao Buzz</span>
        </div>

        <div className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
          <span>AIR-GAP READY</span>
        </div>
      </header>

      {/* Main Dynamic View Surface */}
      <main className="flex-1 overflow-y-auto p-4 pb-24">
        {/* VIEW 1: HOME WORKBENCH (3-Step Tool Runner) */}
        {activeTab === 'home' && (
          <div className="space-y-4">
            {/* Active Tool Header */}
            <div className="p-4 rounded-xl border border-[#E2E5EB] bg-white shadow-enterprise flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AnimatedToolIcon categoryId={selectedTool.categoryId} category={selectedTool.category} size="md" />
                <div>
                  <h2 className="font-bold text-sm text-[#111827] line-clamp-1">{selectedTool.title}</h2>
                  <span className="text-[11px] font-mono text-[#6B7280]">{selectedTool.category}</span>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('apps')}
                className="px-2.5 py-1 rounded bg-[#F3F4F6] text-xs font-semibold text-[#0F62FE]"
              >
                Switch
              </button>
            </div>

            {/* Segmented Step Progress Bar */}
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setStep(1)}
                className={`flex-1 py-1 text-center text-xs font-semibold border-b-2 transition-colors ${
                  step === 1 ? 'border-[#0F62FE] text-[#0F62FE]' : 'border-[#E2E5EB] text-[#9CA3AF]'
                }`}
              >
                1. Input Data
              </button>
              <button 
                onClick={() => setStep(2)}
                className={`flex-1 py-1 text-center text-xs font-semibold border-b-2 transition-colors ${
                  step === 2 ? 'border-[#0F62FE] text-[#0F62FE]' : 'border-[#E2E5EB] text-[#9CA3AF]'
                }`}
              >
                2. Parameters
              </button>
              <button 
                onClick={() => setStep(3)}
                className={`flex-1 py-1 text-center text-xs font-semibold border-b-2 transition-colors ${
                  step === 3 ? 'border-[#0F62FE] text-[#0F62FE]' : 'border-[#E2E5EB] text-[#9CA3AF]'
                }`}
              >
                3. Live Result
              </button>
            </div>

            {/* Step Content with Horizontal Slide Transitions */}
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.15 }}
                  className="p-4 rounded-xl border border-[#E2E5EB] bg-white shadow-enterprise space-y-3"
                >
                  <label className="block text-xs font-semibold text-[#111827]">
                    {selectedTool.inputs[0]?.label || 'Provide Input Content'}
                  </label>
                  <textarea
                    value={inputs.input}
                    onChange={(e) => setInputs({ ...inputs, input: e.target.value })}
                    rows={8}
                    className="w-full p-3 rounded-lg border border-[#E2E5EB] bg-[#F8F9FA] font-mono text-xs text-[#111827] focus:outline-none focus:border-[#0F62FE]"
                    placeholder="Enter or paste data..."
                  />
                  <button
                    onClick={() => setStep(2)}
                    className="w-full py-2.5 rounded-lg bg-[#0F62FE] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <span>Proceed to Parameters</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.15 }}
                  className="p-4 rounded-xl border border-[#E2E5EB] bg-white shadow-enterprise space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#111827]">Engine Parameters</span>
                    <button onClick={() => setStep(1)} className="text-xs text-[#0F62FE] font-medium flex items-center gap-1">
                      <ArrowLeft className="w-3 h-3" /> Back
                    </button>
                  </div>

                  <div className="p-3 rounded-lg bg-[#F8F9FA] border border-[#E2E5EB] text-xs text-[#4B5563] space-y-1">
                    <p className="font-semibold text-[#111827]">Local RAM Execution</p>
                    <p>Processed in zero-leak client sandbox via WebAssembly.</p>
                  </div>

                  <button
                    onClick={handleExecute}
                    disabled={executing}
                    className="w-full py-3 rounded-lg bg-[#0F62FE] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>{executing ? 'Computing in RAM...' : 'Execute Now'}</span>
                  </button>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.15 }}
                  className="p-4 rounded-xl border border-[#E2E5EB] bg-white shadow-enterprise space-y-3"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-semibold text-[#111827]">OUTPUT RESULT</span>
                    {executionTime !== null && (
                      <span className="text-emerald-700 font-bold">DONE IN {executionTime}ms</span>
                    )}
                  </div>

                  {output === null ? (
                    <div className="p-8 text-center text-xs text-[#9CA3AF]">
                      No output. Tap &quot;Execute Now&quot;.
                    </div>
                  ) : (
                    <pre className="p-3 rounded-lg border border-[#E2E5EB] bg-[#F8F9FA] font-mono text-xs text-[#111827] overflow-x-auto select-text leading-relaxed max-h-60">
                      {typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output)}
                    </pre>
                  )}

                  <div className="flex gap-2 pt-2">
                    <button
                      onClick={handleCopy}
                      className="flex-1 py-2.5 rounded-lg border border-[#E2E5EB] bg-[#F8F9FA] text-xs font-semibold text-[#111827] flex items-center justify-center gap-1.5"
                    >
                      {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      onClick={handleShare}
                      className="flex-1 py-2.5 rounded-lg bg-[#0F62FE] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>Share / Save</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* VIEW 2: APPS DIRECTORY */}
        {activeTab === 'apps' && (
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-[#111827]">Browse All 584 Tools</h2>
            <div className="grid grid-cols-1 gap-2.5">
              {filteredTools.slice(0, 30).map((tool) => (
                <div
                  key={tool.id}
                  onClick={() => {
                    setSelectedTool(tool);
                    setInputs({ input: tool.inputs[0]?.defaultValue || '' });
                    setStep(1);
                    setActiveTab('home');
                  }}
                  className="p-3 rounded-lg border border-[#E2E5EB] bg-white flex items-center gap-3 active:bg-[#F8F9FA] transition-colors cursor-pointer"
                >
                  <AnimatedToolIcon categoryId={tool.categoryId} category={tool.category} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-[#111827] truncate">{tool.title}</div>
                    <div className="text-[10px] font-mono text-[#6B7280]">{tool.category}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VIEW 3: SEARCH */}
        {activeTab === 'search' && (
          <div className="space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tools by keyword..."
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#E2E5EB] bg-white text-xs text-[#111827] focus:outline-none focus:border-[#0F62FE]"
              />
            </div>
            <div className="space-y-2">
              {filteredTools.slice(0, 20).map((tool) => (
                <div
                  key={tool.id}
                  onClick={() => {
                    setSelectedTool(tool);
                    setInputs({ input: tool.inputs[0]?.defaultValue || '' });
                    setStep(1);
                    setActiveTab('home');
                  }}
                  className="p-3 rounded-lg border border-[#E2E5EB] bg-white text-left cursor-pointer"
                >
                  <div className="font-semibold text-xs text-[#111827]">{tool.title}</div>
                  <div className="text-[11px] text-[#6B7280] line-clamp-1">{tool.description}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VIEW 4: ACCOUNT */}
        {activeTab === 'account' && (
          <div className="p-4 rounded-xl border border-[#E2E5EB] bg-white shadow-enterprise space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-[#E2E5EB]">
              <div className="w-10 h-10 rounded-full bg-[#EDF5FF] text-[#0F62FE] font-bold text-sm flex items-center justify-center">
                {user ? user.displayName.charAt(0) : 'U'}
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#111827]">{user?.displayName || 'Guest User'}</h3>
                <p className="text-xs text-[#6B7280]">{user?.email || 'Zero-Retention Session'}</p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <Link href="/legal/data-guarantee" className="block text-[#0F62FE] font-medium py-1">Zero-Retention Guarantee &rarr;</Link>
              <Link href="/legal/terms" className="block text-[#4B5563] py-1">Terms of Service &rarr;</Link>
              <Link href="/legal/privacy" className="block text-[#4B5563] py-1">Privacy Policy &rarr;</Link>
            </div>
          </div>
        )}
      </main>

      {/* ============================================================ */}
      {/* 5-TAB THUMB-ZONE FIXED BOTTOM NAVIGATION BAR */}
      {/* ============================================================ */}
      <nav className="h-16 border-t border-[#E2E5EB] bg-white flex items-center justify-around fixed bottom-0 left-0 right-0 z-40 shadow-enterprise-lg">
        <button
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
            activeTab === 'home' ? 'text-[#0F62FE]' : 'text-[#6B7280]'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </button>

        <button
          onClick={() => setActiveTab('apps')}
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
            activeTab === 'apps' ? 'text-[#0F62FE]' : 'text-[#6B7280]'
          }`}
        >
          <Grid className="w-5 h-5" />
          <span>Apps</span>
        </button>

        {/* Center Quick Drop + Button */}
        <button
          onClick={() => setQuickDropOpen(true)}
          className="w-12 h-12 rounded-full bg-[#0F62FE] text-white flex items-center justify-center -translate-y-3 shadow-lg active:scale-95 transition-transform"
          title="Quick Drop"
        >
          <Plus className="w-6 h-6" />
        </button>

        <button
          onClick={() => setActiveTab('search')}
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
            activeTab === 'search' ? 'text-[#0F62FE]' : 'text-[#6B7280]'
          }`}
        >
          <Search className="w-5 h-5" />
          <span>Search</span>
        </button>

        <button
          onClick={() => setActiveTab('account')}
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold ${
            activeTab === 'account' ? 'text-[#0F62FE]' : 'text-[#6B7280]'
          }`}
        >
          <User className="w-5 h-5" />
          <span>Account</span>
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
                    setQuickDropOpen(false);
                    setActiveTab('home');
                  }}
                  className="h-24 p-3 rounded-xl border border-[#E2E5EB] bg-[#F8F9FA] flex flex-col items-center justify-center gap-2 text-center"
                >
                  <Camera className="w-6 h-6 text-[#0F62FE]" />
                  <span className="text-xs font-semibold text-[#111827]">Scan OCR</span>
                </button>

                <button
                  onClick={() => {
                    setQuickDropOpen(false);
                    setActiveTab('home');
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
                      setActiveTab('home');
                    } catch (e) {
                      setQuickDropOpen(false);
                    }
                  }}
                  className="h-24 p-3 rounded-xl border border-[#E2E5EB] bg-[#F8F9FA] flex flex-col items-center justify-center gap-2 text-center"
                >
                  <Clipboard className="w-6 h-6 text-[#7C3AED]" />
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
