'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, Grid, ChevronLeft, ChevronRight, Play, Copy, Download, 
  Trash2, Check, Star, ShieldCheck, Zap, Upload, FileCode,
  LayoutDashboard, LogOut, User, RefreshCw, Sparkles, Database
} from 'lucide-react';
import { ToolItem, ToolCategory } from '@banao/shared-types';
import { ALL_TOOLS, TOOL_CATEGORIES, searchTools, getToolBySlug } from '@banao/tool-registry';
import { executeTool } from '@banao/tool-engines';
import { useAuth } from '@/context/AuthContext';
import { AnimatedToolIcon } from '@/components/AnimatedToolIcon';

interface DesktopWorkstationProps {
  initialTool?: ToolItem;
}

export function DesktopWorkstation({ initialTool }: DesktopWorkstationProps) {
  const { user, usageMetrics, recordToolUsage, signOut } = useAuth();
  
  // App Switcher Popover State
  const [appSwitcherOpen, setAppSwitcherOpen] = useState(false);
  
  // Rail collapse: 240px ↔ 64px
  const [railCollapsed, setRailCollapsed] = useState(false);
  
  // Category & Tool selection
  const [selectedTool, setSelectedTool] = useState<ToolItem>(initialTool || ALL_TOOLS[0]);
  const [selectedCatId, setSelectedCatId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Active Workbench States
  const [inputs, setInputs] = useState<Record<string, any>>({
    input: (initialTool || ALL_TOOLS[0]).inputs[0]?.defaultValue || ''
  });
  const [output, setOutput] = useState<any>(null);
  const [executing, setExecuting] = useState(false);
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    setInputs({ input: selectedTool.inputs[0]?.defaultValue || '' });
    setOutput(null);
    setExecutionTime(null);
  }, [selectedTool]);

  const handleExecute = async () => {
    setExecuting(true);
    try {
      const res = await executeTool(selectedTool, inputs);
      if (res.success) {
        setOutput(res.data);
        setExecutionTime(res.executionTimeMs || 0);
        await recordToolUsage(selectedTool.id, selectedTool.categoryId);
      } else {
        setOutput({ error: res.error });
      }
    } catch (e: any) {
      setOutput({ error: e.message });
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

  // Top Most Used from Supabase Telemetry
  const topUsed = usageMetrics.slice(0, 5).map(m => ({
    tool: getToolBySlug(m.toolId) || ALL_TOOLS.find(t => t.id === m.toolId),
    count: m.usageCount
  })).filter(item => Boolean(item.tool)) as { tool: ToolItem; count: number }[];

  const filteredTools = searchTools(searchQuery, selectedCatId);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#F6F7F9] text-[#111827] select-none font-sans">
      {/* ============================================================ */}
      {/* 1. TOP SUITE HEADER (52px, Zoho/Odoo Discipline) */}
      {/* ============================================================ */}
      <header className="h-[52px] border-b border-[#E2E5EB] bg-white px-4 flex items-center justify-between shrink-0 z-40 shadow-enterprise">
        <div className="flex items-center gap-3">
          {/* Odoo 9-Dot App Switcher Button */}
          <div className="relative">
            <button
              onClick={() => setAppSwitcherOpen(!appSwitcherOpen)}
              className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#4B5563] hover:text-[#111827] transition-colors"
              title="Odoo-style App Switcher"
            >
              <Grid className="w-5 h-5" />
            </button>

            {/* Staggered Popover of all 28 Categories */}
            <AnimatePresence>
              {appSwitcherOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 6 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 top-12 w-96 p-4 rounded-xl border border-[#E2E5EB] bg-white shadow-enterprise-lg grid grid-cols-3 gap-3 z-50 max-h-[460px] overflow-y-auto"
                >
                  <div className="col-span-3 text-xs font-mono uppercase tracking-wider text-[#6B7280] pb-2 border-b border-[#F1F3F7]">
                    28 Enterprise Applications
                  </div>
                  {TOOL_CATEGORIES.map((cat, idx) => (
                    <motion.button
                      key={cat.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.015 }}
                      onClick={() => {
                        setSelectedCatId(cat.id);
                        setAppSwitcherOpen(false);
                      }}
                      className="p-2.5 rounded-lg border border-[#E2E5EB] hover:border-[#CBD5E1] hover:bg-[#F8F9FA] flex flex-col items-center text-center gap-1.5 transition-all"
                    >
                      <AnimatedToolIcon categoryId={cat.id} category={cat.title} size="sm" />
                      <span className="text-[11px] font-semibold text-[#111827] line-clamp-1">
                        {cat.title}
                      </span>
                      <span className="text-[9px] font-mono text-[#6B7280]">
                        {cat.toolCount} tools
                      </span>
                    </motion.button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Logo & Brand */}
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-[#0F62FE] flex items-center justify-center text-white font-bold text-xs shadow-sm">
              564
            </div>
            <span className="font-extrabold text-sm tracking-tight text-[#111827]">
              Banao Buzz <span className="font-normal text-xs text-[#6B7280]">Suite</span>
            </span>
          </Link>
        </div>

        {/* Center Cmd+K Search Bar */}
        <div className="flex-1 max-w-lg mx-6">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 584 tools (⌘K)..."
              className="w-full pl-9 pr-12 py-1.5 rounded-md bg-[#F6F7F9] border border-[#E2E5EB] text-xs text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#0F62FE] transition-colors"
            />
            <kbd className="absolute right-3 top-2 px-1.5 py-0.5 text-[9px] font-mono rounded bg-white border border-[#E2E5EB] text-[#6B7280]">
              ⌘K
            </kbd>
          </div>
        </div>

        {/* Right Status Dot & User Avatar */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
            <span>LOCAL ENGINE READY</span>
          </div>

          <div className="flex items-center gap-2 pl-3 border-l border-[#E2E5EB]">
            <div className="w-7 h-7 rounded-full bg-[#EDF5FF] text-[#0F62FE] border border-[#D0E2FF] flex items-center justify-center font-bold text-xs">
              {user ? user.displayName.charAt(0).toUpperCase() : 'U'}
            </div>
            <button
              onClick={() => signOut()}
              className="p-1.5 rounded hover:bg-[#F3F4F6] text-[#6B7280] hover:text-red-600 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* ============================================================ */}
      {/* 2. BODY WORKSPACE (Collapsible App Rail + Split Canvas) */}
      {/* ============================================================ */}
      <div className="flex-1 flex overflow-hidden">
        {/* Collapsible Left Rail (240px ↔ 64px, Zoho/WordPress Style) */}
        <motion.aside
          animate={{ width: railCollapsed ? 64 : 260 }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          className="border-r border-[#E2E5EB] bg-white flex flex-col shrink-0 overflow-hidden shadow-enterprise"
        >
          {/* Rail Header with Toggle */}
          <div className="p-3 border-b border-[#E2E5EB] flex items-center justify-between">
            {!railCollapsed && (
              <span className="text-xs font-mono uppercase tracking-wider text-[#6B7280]">
                Workspace Rail
              </span>
            )}
            <button
              onClick={() => setRailCollapsed(!railCollapsed)}
              className="p-1 rounded hover:bg-[#F3F4F6] text-[#6B7280] ml-auto"
              title={railCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {railCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* Rail Content */}
          <div className="flex-1 overflow-y-auto p-2 space-y-4">
            {/* Top: Most Used Tools Section */}
            {topUsed.length > 0 && !railCollapsed && (
              <div className="space-y-1">
                <span className="px-2 text-[10px] font-mono uppercase tracking-wider text-[#9CA3AF]">
                  Most Used
                </span>
                {topUsed.map(({ tool, count }) => (
                  <button
                    key={tool.id}
                    onClick={() => setSelectedTool(tool)}
                    className={`w-full p-2 rounded-md flex items-center justify-between text-left transition-colors ${
                      tool.id === selectedTool.id ? 'bg-[#EDF5FF] text-[#0F62FE] font-semibold' : 'hover:bg-[#F8F9FA] text-[#4B5563]'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <AnimatedToolIcon categoryId={tool.categoryId} category={tool.category} size="sm" />
                      <span className="text-xs truncate">{tool.title}</span>
                    </div>
                    <span className="text-[10px] font-mono text-[#0F62FE] bg-white px-1.5 py-0.5 rounded border border-[#D0E2FF]">
                      {count}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Scrollable Categories List */}
            <div className="space-y-1">
              {!railCollapsed && (
                <span className="px-2 text-[10px] font-mono uppercase tracking-wider text-[#9CA3AF]">
                  App Directory ({filteredTools.length})
                </span>
              )}
              {filteredTools.map((tool) => {
                const isSelected = tool.id === selectedTool.id;
                return (
                  <button
                    key={tool.id}
                    onClick={() => setSelectedTool(tool)}
                    className={`w-full p-2 rounded-md flex items-center gap-2 text-left transition-colors ${
                      isSelected ? 'bg-[#EDF5FF] text-[#0F62FE] font-semibold border border-[#D0E2FF]' : 'hover:bg-[#F8F9FA] text-[#4B5563]'
                    }`}
                    title={tool.title}
                  >
                    <AnimatedToolIcon categoryId={tool.categoryId} category={tool.category} size="sm" />
                    {!railCollapsed && (
                      <div className="flex-1 min-w-0">
                        <div className="text-xs truncate text-[#111827]">{tool.title}</div>
                        <div className="text-[10px] font-mono text-[#6B7280] truncate">{tool.category}</div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </motion.aside>

        {/* Main Workstation Canvas */}
        <main className="flex-1 flex flex-col overflow-hidden bg-[#F6F7F9]">
          {/* Active Tool Header Strip */}
          <div className="h-14 border-b border-[#E2E5EB] bg-white px-6 flex items-center justify-between shadow-enterprise">
            <div className="flex items-center gap-3">
              <AnimatedToolIcon categoryId={selectedTool.categoryId} category={selectedTool.category} size="md" />
              <div>
                <h1 className="font-bold text-base text-[#111827]">{selectedTool.title}</h1>
                <span className="text-xs font-mono text-[#6B7280]">{selectedTool.category} &bull; 100% In-Browser</span>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setInputs({ input: '' });
                  setOutput(null);
                }}
                className="px-3 py-1.5 rounded-md border border-[#E2E5EB] bg-white hover:bg-[#F8F9FA] text-xs font-medium text-[#4B5563] flex items-center gap-1.5 shadow-enterprise"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>

              <button
                onClick={handleCopy}
                disabled={!output}
                className="px-3 py-1.5 rounded-md border border-[#E2E5EB] bg-white hover:bg-[#F8F9FA] text-xs font-medium text-[#4B5563] disabled:opacity-40 flex items-center gap-1.5 shadow-enterprise"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                onClick={handleExecute}
                disabled={executing}
                className="px-4 py-1.5 rounded-md bg-[#0F62FE] hover:bg-[#0353E9] text-white text-xs font-semibold flex items-center gap-2 shadow-sm"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>{executing ? 'Computing...' : 'Run Tool'}</span>
                <kbd className="text-[10px] opacity-75 font-mono">^Enter</kbd>
              </button>
            </div>
          </div>

          {/* WordPress/Linear Side-by-Side Split Workspace */}
          <div className="flex-1 flex overflow-hidden p-6 gap-6">
            {/* Left Split: Input & Controls */}
            <div className="w-1/2 rounded-xl border border-[#E2E5EB] bg-white flex flex-col shadow-enterprise overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E2E5EB] bg-[#FAFAFC] flex items-center justify-between text-xs font-semibold text-[#111827]">
                <span>INPUT PARAMETERS</span>
                <span className="text-[10px] font-mono text-[#6B7280]">RAM-Only Execution</span>
              </div>

              <div className="flex-1 p-5 overflow-y-auto space-y-4">
                {/* Smart Drag & Dropzone with magnetic dashed border animation */}
                <div
                  onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOver(false);
                    const file = e.dataTransfer.files[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        setInputs({ ...inputs, input: event.target?.result as string });
                      };
                      reader.readAsText(file);
                    }
                  }}
                  className={`p-6 rounded-lg border-2 border-dashed text-center transition-all cursor-pointer ${
                    isDragOver 
                      ? 'border-[#0F62FE] bg-[#EDF5FF] animate-dropzone-dash' 
                      : 'border-[#E2E5EB] bg-[#F8F9FA] hover:border-[#CBD5E1]'
                  }`}
                >
                  <Upload className="w-6 h-6 text-[#0F62FE] mx-auto mb-2" />
                  <p className="text-xs font-semibold text-[#111827]">
                    Drop file here or paste contents below
                  </p>
                  <p className="text-[11px] text-[#6B7280]">
                    Processed in local WebAssembly memory (0 bytes uploaded)
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                    {selectedTool.inputs[0]?.label || 'Raw Input Data'}
                  </label>
                  <textarea
                    value={inputs.input}
                    onChange={(e) => setInputs({ ...inputs, input: e.target.value })}
                    rows={12}
                    className="w-full p-3 rounded-lg border border-[#E2E5EB] bg-[#F8F9FA] font-mono text-xs text-[#111827] focus:outline-none focus:border-[#0F62FE] leading-relaxed resize-none"
                    placeholder="Enter or paste data here..."
                  />
                </div>
              </div>
            </div>

            {/* Right Split: Live Output Canvas */}
            <div className="w-1/2 rounded-xl border border-[#E2E5EB] bg-white flex flex-col shadow-enterprise overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E2E5EB] bg-[#FAFAFC] flex items-center justify-between text-xs font-semibold text-[#111827]">
                <div className="flex items-center gap-2">
                  <span>LIVE OUTPUT CANVAS</span>
                  {executionTime !== null && (
                    <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      DONE IN {executionTime}ms
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-mono text-[#6B7280]">Ephemeral Output</span>
              </div>

              <div className="flex-1 p-5 overflow-y-auto">
                {output === null ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-[#9CA3AF] p-8 space-y-2">
                    <Sparkles className="w-8 h-8 text-[#CBD5E1]" />
                    <p className="text-xs font-medium text-[#4B5563]">Press &quot;Run Tool&quot; to compute results.</p>
                    <p className="text-[11px] text-[#9CA3AF]">Zero cloud dependencies &bull; 100% private execution</p>
                  </div>
                ) : (
                  <div className="h-full flex flex-col">
                    {typeof output === 'object' && output.error ? (
                      <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-xs font-mono text-red-700">
                        Error: {output.error}
                      </div>
                    ) : (
                      <pre className="flex-1 p-4 rounded-lg border border-[#E2E5EB] bg-[#F8F9FA] font-mono text-xs text-[#111827] overflow-auto leading-relaxed select-text shadow-inner">
                        {typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output)}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
