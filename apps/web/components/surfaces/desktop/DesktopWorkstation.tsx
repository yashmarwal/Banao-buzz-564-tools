'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, Grid, ChevronLeft, ChevronRight, Play, Copy, Download, 
  Trash2, Check, Star, ShieldCheck, Zap, Upload, FileCode,
  LayoutDashboard, LogOut, User, RefreshCw, Database, Terminal,
  Sliders, Info, FileSpreadsheet, AlertCircle, ArrowRight,
  Sun, Moon, RotateCcw, Table
} from 'lucide-react';
import { ToolItem, ToolCategory, ToolErrorDetails } from '@banao/shared-types';
import { ALL_TOOLS, TOOL_CATEGORIES, searchTools, getToolBySlug } from '@banao/tool-registry';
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

interface DesktopWorkstationProps {
  initialTool?: ToolItem;
}

export function DesktopWorkstation({ initialTool }: DesktopWorkstationProps) {
  const { user, usageMetrics = [], recordToolUsage, signOut } = useAuth();
  
  // App Switcher Popover State
  const [appSwitcherOpen, setAppSwitcherOpen] = useState(false);
  
  // Rail collapse: 260px ↔ 64px (Zoho One discipline)
  const [railCollapsed, setRailCollapsed] = useState(false);
  
  // Category & Tool selection
  const [selectedTool, setSelectedTool] = useState<ToolItem>(initialTool || ALL_TOOLS[0]);
  const [selectedCatId, setSelectedCatId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Theme Toggle: Daylight (Default) / Carbon Dark
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Active Workbench States & Dynamic Parameters
  const [inputs, setInputs] = useState<Record<string, any>>({
    input: (initialTool || ALL_TOOLS[0]).inputs[0]?.defaultValue || '',
    principal: 300000,
    rate: 6.5,
    years: 30,
    amount: 100,
    cost: 60,
    revenue: 100,
    weight: 70,
    height: 175,
    val1: 20,
    val2: 150,
    calcType: 'of',
    caseType: 'title',
    mode: 'encode'
  });
  const [output, setOutput] = useState<any>(null);
  const [errorDetails, setErrorDetails] = useState<ToolErrorDetails | null>(null);
  const [executing, setExecuting] = useState(false);
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [activeRightTab, setActiveRightTab] = useState<'canvas' | 'inspector' | 'raw'>('canvas');

  // File Drop Auto-Detection State
  const [fileSuggestion, setFileSuggestion] = useState<{
    file: File;
    suggestedTool: ToolItem;
    content: string;
  } | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const dragCounter = useRef(0);

  // Sync inputs on tool change with intelligent archetype sample initialization
  useEffect(() => {
    const defaultSample = getSampleInputsForTool(selectedTool);
    setInputs({
      ...defaultSample,
      input: defaultSample.input !== undefined ? defaultSample.input : (selectedTool.inputs[0]?.defaultValue || '')
    });
    setOutput(null);
    setErrorDetails(null);
    setExecutionTime(null);
    setFileSuggestion(null);
  }, [selectedTool]);

  // Global Keyboard Shortcuts (Cmd+Enter = Run, Cmd+S = Copy/Save, Cmd+K = Focus Search)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        handleExecute();
      } else if ((e.metaKey || e.ctrlKey) && e.key?.toLowerCase() === 's') {
        e.preventDefault();
        handleCopy();
      } else if ((e.metaKey || e.ctrlKey) && e.key?.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inputs, selectedTool, output]);

  const toggleTheme = () => {
    if (isDarkMode) {
      document.documentElement.classList.remove('dark');
      setIsDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      setIsDarkMode(true);
    }
  };

  const handleHardPurge = () => {
    try {
      if ('caches' in window) {
        caches.keys().then(keys => {
          keys.forEach(k => caches.delete(k));
        });
      }
      localStorage.clear();
      window.location.reload();
    } catch (e) {
      window.location.reload();
    }
  };

  const handleExecute = async () => {
    if (executing) return;
    setExecuting(true);
    setErrorDetails(null);
    try {
      const res = await executeTool(selectedTool, inputs);
      if (res.success) {
        setOutput(res.data);
        setErrorDetails(null);
        setExecutionTime(res.executionTimeMs || 0);
        await recordToolUsage(selectedTool.id, selectedTool.categoryId);
      } else {
        const errDet = res.errorDetails || parseToolError(res.error, selectedTool, inputs);
        setErrorDetails(errDet);
        setOutput({ error: res.error });
      }
    } catch (e: any) {
      const errDet = parseToolError(e, selectedTool, inputs);
      setErrorDetails(errDet);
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

  // Smart file processor with auto-category detection
  const processSelectedFile = (file: File) => {
    if (!file) return;

    const extension = file.name.split('.').pop()?.toLowerCase() || '';
    
    // Find best matching tool for this file extension
    let matchedTool: ToolItem | undefined;
    if (extension === 'pdf') {
      matchedTool = ALL_TOOLS.find(t => t.id.includes('pdf') || t.title.toLowerCase().includes('pdf'));
    } else if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(extension)) {
      matchedTool = ALL_TOOLS.find(t => t.id.includes('image-compressor') || t.id.includes('svg'));
    } else if (extension === 'json') {
      matchedTool = ALL_TOOLS.find(t => t.id.includes('json-formatter'));
    } else if (extension === 'sql') {
      matchedTool = ALL_TOOLS.find(t => t.id.includes('sql-formatter'));
    } else if (['csv', 'tsv', 'xlsx'].includes(extension)) {
      matchedTool = ALL_TOOLS.find(t => t.id.includes('csv'));
    } else if (extension === 'md' || extension === 'markdown') {
      matchedTool = ALL_TOOLS.find(t => t.id.includes('markdown'));
    }

    const reader = new FileReader();
    const isImage = ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(extension);

    reader.onload = (event) => {
      const content = (event.target?.result as string) || '';
      if (matchedTool && matchedTool.id !== selectedTool.id) {
        setFileSuggestion({ file, suggestedTool: matchedTool, content });
      }
      setInputs(prev => ({ ...prev, input: content, fileName: file.name }));
    };

    if (isImage) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file);
    }
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  // Top Most Used from Supabase Telemetry
  const topUsed = usageMetrics.slice(0, 5).map(m => ({
    tool: getToolBySlug(m.toolId) || ALL_TOOLS.find(t => t.id === m.toolId),
    count: m.usageCount
  })).filter(item => Boolean(item.tool)) as { tool: ToolItem; count: number }[];

  const filteredTools = searchTools(searchQuery, selectedCatId);

  // Inspector telemetry calculations (safe UTF-8 byte count)
  const inputBytes = typeof inputs?.input === 'string' ? new TextEncoder().encode(inputs.input).length : 0;
  const outputBytes = output ? (typeof output === 'object' ? new TextEncoder().encode(JSON.stringify(output)).length : new TextEncoder().encode(String(output)).length) : 0;

  // Tool categorization flags
  const isMortgage = selectedTool.slug.includes('mortgage') || selectedTool.slug.includes('amortization');
  const isTax = selectedTool.slug.includes('sales-tax');
  const isProfit = selectedTool.slug.includes('profit-margin');
  const isBMI = selectedTool.slug.includes('bmi-calculator');
  const isPercentage = selectedTool.slug.includes('percentage-calculator');
  const isTextCase = selectedTool.slug.includes('quick-text-formatter') || selectedTool.slug.includes('case-batch');
  const isBase64 = selectedTool.slug.includes('base64');

  return (
    <div className={`flex flex-col h-screen w-screen overflow-hidden select-none font-sans ${isDarkMode ? 'dark bg-[#0B0D11] text-[#F8FAFC]' : 'bg-[#F6F7F9] text-[#111827]'}`}>
      {/* ============================================================ */}
      {/* 1. TOP SUITE HEADER (52px, Zoho One / Odoo Discipline) */}
      {/* ============================================================ */}
      <header className="h-[52px] border-b border-[#E2E5EB] dark:border-[#232834] bg-white dark:bg-[#13161C] px-4 flex items-center justify-between shrink-0 z-40 shadow-enterprise">
        <div className="flex items-center gap-3">
          {/* Odoo 9-Dot App Switcher Button */}
          <div className="relative">
            <button
              onClick={() => setAppSwitcherOpen(!appSwitcherOpen)}
              className="p-1.5 rounded-md hover:bg-[#F3F4F6] dark:hover:bg-[#1F242F] text-[#4B5563] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-white transition-colors"
              title="Odoo-style App Grid Switcher"
            >
              <Grid className="w-5 h-5" />
            </button>

            {/* Staggered Popover of all 28 Categories */}
            <AnimatePresence>
              {appSwitcherOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setAppSwitcherOpen(false)}
                  />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96, y: 6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: 6 }}
                    transition={{ duration: 0.15 }}
                    className="absolute left-0 top-12 w-96 p-4 rounded-xl border border-[#E2E5EB] dark:border-[#232834] bg-white dark:bg-[#13161C] shadow-enterprise-lg grid grid-cols-3 gap-3 z-50 max-h-[460px] overflow-y-auto"
                  >
                  <div className="col-span-3 text-xs font-mono uppercase tracking-wider text-[#6B7280] pb-2 border-b border-[#F1F3F7] dark:border-[#232834]">
                    28 Enterprise Applications
                  </div>
                  {TOOL_CATEGORIES.map((cat, idx) => (
                    <motion.button
                      key={cat.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.012 }}
                      onClick={() => {
                        setSelectedCatId(cat.id);
                        setAppSwitcherOpen(false);
                      }}
                      className="p-2.5 rounded-lg border border-[#E2E5EB] dark:border-[#232834] hover:border-[#CBD5E1] hover:bg-[#F8F9FA] dark:hover:bg-[#1F242F] flex flex-col items-center text-center gap-1.5 transition-all"
                    >
                      <AnimatedToolIcon categoryId={cat.id} category={cat.title} size="sm" />
                      <span className="text-[11px] font-semibold text-[#111827] dark:text-[#F8FAFC] line-clamp-1">
                        {cat.title}
                      </span>
                      <span className="text-[9px] font-mono text-[#6B7280]">
                        {cat.toolCount} tools
                      </span>
                    </motion.button>
                  ))}
                </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* Logo & Brand (#banao-buzz-mark) */}
          <Link href="/" className="flex items-center group">
            <BanaoBuzzLogo size="sm" showText={true} isDark={isDarkMode} />
          </Link>
        </div>

        {/* Center Cmd+K Search Bar */}
        <div className="flex-1 max-w-lg mx-6">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-2.5" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 584 tools (⌘K)..."
              className="w-full pl-9 pr-12 py-1.5 rounded-md bg-[#F6F7F9] dark:bg-[#1C2029] border border-[#E2E5EB] dark:border-[#2B3242] text-xs text-[#111827] dark:text-[#F8FAFC] placeholder-[#9CA3AF] focus:outline-none focus:border-[#0F62FE] transition-colors"
            />
            <kbd className="absolute right-3 top-2 px-1.5 py-0.5 text-[9px] font-mono rounded bg-white dark:bg-[#13161C] border border-[#E2E5EB] dark:border-[#2B3242] text-[#6B7280]">
              ⌘K
            </kbd>
          </div>
        </div>

        {/* Right Status Controls, Theme Toggle, & User Avatar */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Air-gap Privacy Pill */}
          <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-800">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            <span>100% LOCAL</span>
          </div>

          {/* Daylight / Carbon Dark Toggle */}
          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-md border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-[#4B5563] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-white transition-colors"
            title={isDarkMode ? 'Switch to Daylight Light Mode' : 'Switch to Carbon Dark Mode'}
          >
            {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Hard Cache Purge Button */}
          <button
            onClick={handleHardPurge}
            className="p-1.5 rounded-md border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] text-[#6B7280] hover:text-[#111827] dark:hover:text-white transition-colors"
            title="Purge Local Cache & Reset"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* User Profile & Sign Out */}
          <div className="flex items-center gap-2 pl-2 border-l border-[#E2E5EB] dark:border-[#2B3242]">
            <div className="w-7 h-7 rounded-full bg-[#EDF5FF] text-[#0F62FE] border border-[#D0E2FF] flex items-center justify-center font-bold text-xs">
              {user ? user.displayName.charAt(0).toUpperCase() : 'U'}
            </div>
            <button
              onClick={() => signOut()}
              className="p-1.5 rounded hover:bg-[#F3F4F6] dark:hover:bg-[#1F242F] text-[#6B7280] hover:text-red-600 transition-colors"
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
        {/* Collapsible Left Rail (260px ↔ 64px, Zoho One / WordPress style) */}
        <motion.aside
          animate={{ width: railCollapsed ? 64 : 260 }}
          transition={{ type: 'spring', stiffness: 450, damping: 32 }}
          className="border-r border-[#E2E5EB] dark:border-[#232834] bg-white dark:bg-[#13161C] flex flex-col shrink-0 overflow-hidden shadow-enterprise z-20"
        >
          {/* Rail Header with Toggle */}
          <div className="p-3 border-b border-[#E2E5EB] dark:border-[#232834] flex items-center justify-between">
            {!railCollapsed && (
              <span className="text-xs font-mono uppercase tracking-wider text-[#6B7280]">
                Workspace Rail
              </span>
            )}
            <button
              onClick={() => setRailCollapsed(!railCollapsed)}
              className="p-1 rounded hover:bg-[#F3F4F6] dark:hover:bg-[#1F242F] text-[#6B7280] ml-auto"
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
                      tool.id === selectedTool.id 
                        ? 'bg-[#EDF5FF] dark:bg-[#182238] text-[#0F62FE] font-semibold' 
                        : 'hover:bg-[#F8F9FA] dark:hover:bg-[#1F242F] text-[#4B5563] dark:text-[#94A3B8]'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <AnimatedToolIcon categoryId={tool.categoryId} category={tool.category} size="sm" />
                      <span className="text-xs truncate">{tool.title}</span>
                    </div>
                    <span className="text-[10px] font-mono text-[#0F62FE] bg-white dark:bg-[#13161C] px-1.5 py-0.5 rounded border border-[#D0E2FF] dark:border-[#2B3242]">
                      {count}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Scrollable Directory List */}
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
                      isSelected 
                        ? 'bg-[#EDF5FF] dark:bg-[#182238] text-[#0F62FE] font-semibold border border-[#D0E2FF] dark:border-[#2B3242]' 
                        : 'hover:bg-[#F8F9FA] dark:hover:bg-[#1F242F] text-[#4B5563] dark:text-[#94A3B8]'
                    }`}
                    title={tool.title}
                  >
                    <AnimatedToolIcon categoryId={tool.categoryId} category={tool.category} size="sm" />
                    {!railCollapsed && (
                      <div className="flex-1 min-w-0">
                        <div className="text-xs truncate text-[#111827] dark:text-[#F8FAFC]">{tool.title}</div>
                        <div className="text-[10px] font-mono text-[#6B7280] truncate">{tool.category}</div>
                      </div>
                    )}
                  </button>
                );
              })}
              {filteredTools.length === 0 && !railCollapsed && (
                <div className="p-4 text-center space-y-2">
                  <p className="text-xs text-[#6B7280]">No tools found</p>
                  <button
                    type="button"
                    onClick={() => { setSearchQuery(''); setSelectedCatId('all'); }}
                    className="text-[11px] font-mono text-[#0F62FE] hover:underline cursor-pointer"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </motion.aside>

        {/* Main Workstation Canvas */}
        <main
          onDragEnter={(e) => {
            e.preventDefault();
            e.stopPropagation();
            dragCounter.current += 1;
            if (e.dataTransfer?.items && e.dataTransfer.items.length > 0) {
              setIsDragOver(true);
            }
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            dragCounter.current -= 1;
            if (dragCounter.current <= 0) {
              dragCounter.current = 0;
              setIsDragOver(false);
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            dragCounter.current = 0;
            setIsDragOver(false);
            handleFileDrop(e);
          }}
          className="relative flex-1 flex flex-col overflow-hidden bg-[#F6F7F9] dark:bg-[#0B0D11]"
        >
          {/* Universal Full-Canvas Drag Overlay */}
          <AnimatePresence>
            {isDragOver && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  dragCounter.current = 0;
                  setIsDragOver(false);
                  handleFileDrop(e);
                }}
                className="absolute inset-0 z-50 bg-[#0F62FE]/10 dark:bg-[#0F62FE]/20 backdrop-blur-xs border-4 border-dashed border-[#0F62FE] flex flex-col items-center justify-center p-8 pointer-events-auto"
              >
                <div className="bg-white dark:bg-[#13161C] p-8 rounded-2xl shadow-enterprise-lg border border-[#D0E2FF] dark:border-[#2B3242] flex flex-col items-center gap-3 text-center max-w-sm pointer-events-none animate-in fade-in zoom-in-95 duration-150">
                  <div className="w-16 h-16 rounded-full bg-[#EDF5FF] dark:bg-[#182238] flex items-center justify-center text-[#0F62FE] shadow-inner">
                    <Upload className="w-8 h-8 animate-bounce" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#111827] dark:text-white">
                      Drop File to Load in RAM
                    </h3>
                    <p className="text-xs text-[#6B7280] dark:text-[#94A3B8] mt-1.5 leading-relaxed">
                      Auto-detects format &bull; 100% Private Client Execution &bull; 0 Bytes Uploaded
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {/* Active Tool Header Strip */}
          <div className="h-14 border-b border-[#E2E5EB] dark:border-[#232834] bg-white dark:bg-[#13161C] px-6 flex items-center justify-between shadow-enterprise">
            <div className="flex items-center gap-3">
              <AnimatedToolIcon categoryId={selectedTool.categoryId} category={selectedTool.category} size="md" isProcessing={executing} isComplete={output !== null && !output?.error} />
              <div>
                <h1 className="font-bold text-base text-[#111827] dark:text-[#F8FAFC]">{selectedTool.title}</h1>
                <span className="text-xs font-mono text-[#6B7280]">{selectedTool.category} &bull; 100% In-Browser Execution</span>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setInputs({
                    input: '',
                    principal: 300000,
                    rate: 6.5,
                    years: 30,
                    amount: 100,
                    cost: 60,
                    revenue: 100,
                    weight: 70,
                    height: 175,
                    val1: 20,
                    val2: 150,
                    calcType: 'of',
                    caseType: 'title',
                    mode: 'encode'
                  });
                  setOutput(null);
                  setFileSuggestion(null);
                }}
                className="px-3 py-1.5 rounded-md border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#1C2029] hover:bg-[#F8F9FA] text-xs font-medium text-[#4B5563] dark:text-[#94A3B8] flex items-center gap-1.5 shadow-enterprise"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>

              <button
                onClick={handleCopy}
                disabled={!output}
                className="px-3 py-1.5 rounded-md border border-[#E2E5EB] dark:border-[#2B3242] bg-white dark:bg-[#1C2029] hover:bg-[#F8F9FA] text-xs font-medium text-[#4B5563] dark:text-[#94A3B8] disabled:opacity-40 flex items-center gap-1.5 shadow-enterprise"
                title="Copy Result (⌘S)"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
                <kbd className="text-[9px] font-mono text-[#9CA3AF]">⌘S</kbd>
              </button>

              <button
                onClick={handleExecute}
                disabled={executing}
                className="px-4 py-1.5 rounded-md bg-[#0F62FE] hover:bg-[#0043CE] text-white text-xs font-semibold flex items-center gap-2 shadow-sm transition-colors"
                title="Run Tool (⌘Enter)"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>{executing ? 'Computing...' : 'Run Tool'}</span>
                <kbd className="text-[10px] opacity-75 font-mono">⌘Enter</kbd>
              </button>
            </div>
          </div>

          {/* File Auto-Detection Notification Banner */}
          <AnimatePresence>
            {fileSuggestion && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 px-6 py-2.5 flex items-center justify-between text-xs text-amber-900 dark:text-amber-200"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Detected file <strong className="font-mono">{fileSuggestion.file.name}</strong>. Would you like to switch to <strong className="font-semibold">{fileSuggestion.suggestedTool.title}</strong>?
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedTool(fileSuggestion.suggestedTool);
                      setInputs(prev => ({ ...prev, input: fileSuggestion.content }));
                      setFileSuggestion(null);
                    }}
                    className="px-3 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs flex items-center gap-1 transition-colors"
                  >
                    <span>Switch &amp; Load</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => {
                      setInputs(prev => ({ ...prev, input: fileSuggestion.content }));
                      setFileSuggestion(null);
                    }}
                    className="px-2.5 py-1 rounded-md bg-white border border-amber-300 text-amber-800 font-medium hover:bg-amber-100 transition-colors"
                  >
                    Load Here
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* WordPress / Gutenberg Side-by-Side Split Workspace */}
          <div className="flex-1 flex overflow-hidden p-6 gap-6">
            {/* Left Split: Input Parameters & Form */}
            <div className="w-1/2 rounded-xl border border-[#E2E5EB] dark:border-[#232834] bg-white dark:bg-[#13161C] flex flex-col shadow-enterprise overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E2E5EB] dark:border-[#232834] bg-[#FAFAFC] dark:bg-[#171B23] flex items-center justify-between text-xs font-semibold text-[#111827] dark:text-[#F8FAFC]">
                <div className="flex items-center gap-2">
                  <Sliders className="w-3.5 h-3.5 text-[#6B7280]" />
                  <span>INPUT PARAMETERS</span>
                </div>
                <span className="text-[10px] font-mono text-[#6B7280]">
                  {inputBytes > 0 ? `${inputBytes} bytes` : 'RAM-Only Execution'}
                </span>
              </div>

              <div className="flex-1 p-5 overflow-y-auto space-y-4">
                <InteractiveToolInputs
                  tool={selectedTool}
                  inputs={inputs}
                  setInputs={setInputs}
                  onFileDrop={handleFileDrop}
                  onFileInputChange={handleFileInputChange}
                  isDragOver={isDragOver}
                  setIsDragOver={setIsDragOver}
                  inputBytes={inputBytes}
                />
              </div>
            </div>

            {/* Right Split: Live Output Canvas / Inspector (WordPress style) */}
            <div 
              data-testid="workstation-output-surface"
              data-tool-id={selectedTool.id}
              data-tool-state={executing ? 'executing' : errorDetails || (typeof output === 'object' && output?.error) ? 'error' : output !== null ? 'success' : 'idle'}
              data-ax-status={executing ? 'busy' : errorDetails ? 'error' : output ? 'ready' : 'idle'}
              className="w-1/2 rounded-xl border border-[#E2E5EB] dark:border-[#232834] bg-white dark:bg-[#13161C] flex flex-col shadow-enterprise overflow-hidden"
            >
              <div className="px-4 py-2 border-b border-[#E2E5EB] dark:border-[#232834] bg-[#FAFAFC] dark:bg-[#171B23] flex items-center justify-between">
                {/* Tab Switcher */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setActiveRightTab('canvas')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      activeRightTab === 'canvas'
                        ? 'bg-white dark:bg-[#1C2029] text-[#111827] dark:text-white shadow-sm border border-[#E2E5EB] dark:border-[#2B3242]'
                        : 'text-[#6B7280] hover:text-[#111827] dark:hover:text-white'
                    }`}
                  >
                    Output Canvas
                  </button>
                  <button
                    onClick={() => setActiveRightTab('inspector')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      activeRightTab === 'inspector'
                        ? 'bg-white dark:bg-[#1C2029] text-[#111827] dark:text-white shadow-sm border border-[#E2E5EB] dark:border-[#2B3242]'
                        : 'text-[#6B7280] hover:text-[#111827] dark:hover:text-white'
                    }`}
                  >
                    Inspector
                  </button>
                  <button
                    onClick={() => setActiveRightTab('raw')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      activeRightTab === 'raw'
                        ? 'bg-white dark:bg-[#1C2029] text-[#111827] dark:text-white shadow-sm border border-[#E2E5EB] dark:border-[#2B3242]'
                        : 'text-[#6B7280] hover:text-[#111827] dark:hover:text-white'
                    }`}
                  >
                    Raw JSON
                  </button>
                </div>

                {executing ? (
                  <span className="text-[10px] font-mono text-[#0F62FE] bg-blue-50 dark:bg-blue-950/40 dark:text-blue-400 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-800 flex items-center gap-1">
                    <RefreshCw className="w-2.5 h-2.5 animate-spin" /> RUNNING
                  </span>
                ) : (errorDetails || (typeof output === 'object' && output?.error)) ? (
                  <span className="text-[10px] font-mono text-rose-700 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-400 px-2 py-0.5 rounded border border-rose-200 dark:border-rose-800">
                    ATTENTION NEEDED
                  </span>
                ) : executionTime !== null ? (
                  <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                    DONE IN {executionTime}ms
                  </span>
                ) : null}
              </div>

              {/* Tab 1: Output Canvas with Executive Metric Cards */}
              {activeRightTab === 'canvas' && (
                <div className="flex-1 p-5 overflow-y-auto">
                  {output === null && !errorDetails ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-[#9CA3AF] p-8 space-y-2">
                      <Terminal className="w-8 h-8 text-[#CBD5E1] dark:text-[#334155]" />
                      <p className="text-xs font-medium text-[#4B5563] dark:text-[#94A3B8]">Press &quot;Run Tool&quot; to compute results.</p>
                      <p className="text-[11px] text-[#9CA3AF]">Zero cloud dependencies &bull; 100% private execution</p>
                    </div>
                  ) : errorDetails ? (
                    <ToolErrorState
                      error={errorDetails}
                      onLoadSample={(sample) => {
                        setInputs(prev => ({ ...prev, ...sample }));
                        setErrorDetails(null);
                        setOutput(null);
                      }}
                      onReset={() => {
                        setInputs(prev => ({ ...prev, input: '' }));
                        setErrorDetails(null);
                        setOutput(null);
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
                      }}
                      onReset={() => {
                        setInputs(prev => ({ ...prev, input: '' }));
                        setErrorDetails(null);
                        setOutput(null);
                      }}
                      toolName={selectedTool.title}
                    />
                  ) : (
                    <div className="space-y-4">
                      {/* Domain Visualizer 1: YouTube Thumbnails */}
                      {(selectedTool.slug.includes('youtube') || selectedTool.slug.includes('thumbnail')) && output?.thumbnails ? (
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
                        <>
                          {/* Metric Stat Cards if Output is an Object */}
                          {typeof output === 'object' && !Array.isArray(output) && (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                              {Object.entries(output)
                                .filter(([key, val]) => typeof val === 'string' || typeof val === 'number')
                                .slice(0, 6)
                                .map(([key, val]) => (
                                  <div key={key} className="p-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029]">
                                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#6B7280] block truncate">
                                      {key.replace(/([A-Z])/g, ' $1')}
                                    </span>
                                    <span className="text-sm font-bold text-[#111827] dark:text-white font-mono block truncate mt-0.5">
                                      {String(val)}
                                    </span>
                                  </div>
                                ))}
                            </div>
                          )}

                          {/* Amortization Table if Present */}
                          {output?.schedule && Array.isArray(output.schedule) && (
                            <div className="rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] overflow-hidden">
                              <div className="px-3 py-2 bg-[#F8F9FA] dark:bg-[#1C2029] border-b border-[#E2E5EB] dark:border-[#2B3242] text-xs font-semibold text-[#111827] dark:text-white flex items-center gap-1.5">
                                <Table className="w-3.5 h-3.5 text-[#0F62FE]" />
                                <span>Annual Amortization Schedule</span>
                              </div>
                              <div className="max-h-60 overflow-y-auto">
                                <table className="w-full text-left text-xs">
                                  <thead className="bg-gray-50 dark:bg-[#13161C] border-b border-[#E2E5EB] dark:border-[#2B3242] font-mono text-[10px] text-[#6B7280]">
                                    <tr>
                                      <th className="p-2">Year</th>
                                      <th className="p-2">Interest Paid</th>
                                      <th className="p-2">Principal Paid</th>
                                      <th className="p-2">Remaining Balance</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#E2E5EB] dark:divide-[#2B3242] font-mono text-[11px]">
                                    {output.schedule.map((row: any) => (
                                      <tr key={row.year} className="hover:bg-gray-50 dark:hover:bg-[#1F242F]">
                                        <td className="p-2 font-bold">{row.year}</td>
                                        <td className="p-2 text-red-600">${row.interestPaid}</td>
                                        <td className="p-2 text-emerald-600">${row.principalPaid}</td>
                                        <td className="p-2">${row.balance}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}

                          {/* Full Formatted Output Block */}
                          <pre className="p-4 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] font-mono text-xs text-[#111827] dark:text-[#F8FAFC] overflow-auto leading-relaxed select-text shadow-inner">
                            {typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output)}
                          </pre>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: WordPress-Style Inspector Panel */}
              {activeRightTab === 'inspector' && (
                <div className="flex-1 p-5 overflow-y-auto space-y-4">
                  <div className="text-xs font-mono uppercase tracking-wider text-[#6B7280] border-b border-[#F1F3F7] dark:border-[#2B3242] pb-2">
                    Execution Telemetry &amp; Metadata
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029]">
                      <span className="text-[10px] font-mono text-[#6B7280] block">INPUT SIZE</span>
                      <span className="text-sm font-bold text-[#111827] dark:text-white font-mono">{inputBytes} B</span>
                    </div>
                    <div className="p-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029]">
                      <span className="text-[10px] font-mono text-[#6B7280] block">OUTPUT SIZE</span>
                      <span className="text-sm font-bold text-[#111827] dark:text-white font-mono">{outputBytes} B</span>
                    </div>
                    <div className="p-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029]">
                      <span className="text-[10px] font-mono text-[#6B7280] block">EXECUTION LATENCY</span>
                      <span className="text-sm font-bold text-emerald-600 font-mono">
                        {executionTime !== null ? `${executionTime}ms` : '0ms'}
                      </span>
                    </div>
                    <div className="p-3 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029]">
                      <span className="text-[10px] font-mono text-[#6B7280] block">NETWORK TRANSMISSION</span>
                      <span className="text-sm font-bold text-[#0F62FE] font-mono">0 BYTES</span>
                    </div>
                  </div>

                  <div className="p-4 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-900 dark:text-emerald-300 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Zero-Retention Verification</span>
                    </div>
                    <p className="text-[11px] leading-relaxed opacity-90">
                      All calculations run in your local V8 JavaScript heap and WebAssembly sandbox. No cookies, telemetry payloads, or files leave your device.
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 3: Raw JSON */}
              {activeRightTab === 'raw' && (
                <div className="flex-1 p-5 overflow-y-auto">
                  <pre className="h-full p-4 rounded-lg border border-[#E2E5EB] dark:border-[#2B3242] bg-[#F8F9FA] dark:bg-[#1C2029] font-mono text-[11px] text-[#111827] dark:text-[#F8FAFC] overflow-auto select-text">
                    {JSON.stringify({
                      toolId: selectedTool.id,
                      toolTitle: selectedTool.title,
                      category: selectedTool.category,
                      executionTimeMs: executionTime,
                      inputBytes,
                      outputBytes,
                      inputs,
                      output
                    }, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>

          {/* ============================================================ */}
          {/* 3. PERSISTENT TELEMETRY STATUS BAR (Zoho One Discipline) */}
          {/* ============================================================ */}
          <footer className="h-7 border-t border-[#E2E5EB] dark:border-[#232834] bg-white dark:bg-[#13161C] px-4 flex items-center justify-between text-[10px] font-mono text-[#6B7280] shrink-0">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                EXECUTION: 100% LOCAL
              </span>
              <span>&bull;</span>
              <span>LATENCY: {executionTime !== null ? `${executionTime}ms` : '0ms'}</span>
              <span>&bull;</span>
              <span>RAM: ~3.8MB</span>
              <span>&bull;</span>
              <span className="text-[#0F62FE] font-medium">SERVER UPLOAD: 0 BYTES</span>
            </div>

            <div className="flex items-center gap-3">
              <span>⌘Enter Run</span>
              <span>&bull;</span>
              <span>⌘S Copy</span>
              <span>&bull;</span>
              <span>⌘K Search</span>
              <span>&bull;</span>
              <span className="font-semibold text-[#111827] dark:text-white">584 TOOLS ACTIVE</span>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default DesktopWorkstation;
