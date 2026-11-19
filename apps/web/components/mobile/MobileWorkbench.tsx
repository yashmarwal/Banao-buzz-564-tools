'use client';

import React, { useState, useEffect } from 'react';
import { 
  Play, Copy, Trash2, Check, Search, Layers, BarChart2, 
  User, ShieldCheck, Globe, Zap, ArrowLeft, X 
} from 'lucide-react';
import { ToolItem, ToolCategory } from '@banao/shared-types';
import { TOOL_CATEGORIES, searchTools } from '@banao/tool-registry';
import { executeTool } from '@banao/tool-engines';
import { useAuth } from '@/context/AuthContext';

interface MobileWorkbenchProps {
  initialTool: ToolItem;
  onOpenAuthModal: () => void;
}

export function MobileWorkbench({ initialTool, onOpenAuthModal }: MobileWorkbenchProps) {
  const { recordToolUsage, user, usageMetrics } = useAuth();
  const [selectedTool, setSelectedTool] = useState<ToolItem>(initialTool);
  const [activeTab, setActiveTab] = useState<'input' | 'output'>('input');
  const [bottomNav, setBottomNav] = useState<'workbench' | 'catalog' | 'stats' | 'account'>('workbench');
  
  const [inputs, setInputs] = useState<Record<string, any>>({
    input: initialTool.inputs[0]?.defaultValue || ''
  });
  const [output, setOutput] = useState<any>(null);
  const [executing, setExecuting] = useState(false);
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  // Catalog search state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCatId, setSelectedCatId] = useState('all');

  useEffect(() => {
    setInputs({ input: selectedTool.inputs[0]?.defaultValue || '' });
    setOutput(null);
    setExecutionTime(null);
    setActiveTab('input');
  }, [selectedTool]);

  const handleExecute = async () => {
    setExecuting(true);
    try {
      const res = await executeTool(selectedTool, inputs);
      if (res.success) {
        setOutput(res.data);
        setExecutionTime(res.executionTimeMs || 0);
        setActiveTab('output'); // Auto switch to output tab on mobile
        await recordToolUsage(selectedTool.id, selectedTool.categoryId);
      } else {
        setOutput({ error: res.error });
        setActiveTab('output');
      }
    } catch (e: any) {
      setOutput({ error: e.message });
      setActiveTab('output');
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

  const catalogResults = searchTools(searchQuery, selectedCatId);

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-3.5rem)] bg-[#09090b] text-zinc-100 select-none overflow-hidden">
      {/* ============================================================ */}
      {/* 1. WORKBENCH VIEW */}
      {/* ============================================================ */}
      {bottomNav === 'workbench' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Active Tool Sub-Header */}
          <div className="p-3 border-b border-zinc-800 bg-[#0c0c0e] flex items-center justify-between">
            <div className="flex-1 min-w-0 pr-2">
              <h1 className="font-bold text-xs truncate text-white">
                {selectedTool.title}
              </h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] font-mono text-zinc-400">
                  {selectedTool.category}
                </span>
                <span className="text-zinc-600">&bull;</span>
                {selectedTool.isOnline ? (
                  <span className="text-[10px] font-mono text-amber-400">Online</span>
                ) : (
                  <span className="text-[10px] font-mono text-emerald-400">Client-Side</span>
                )}
              </div>
            </div>

            {/* Change Tool Shortcut */}
            <button
              onClick={() => setBottomNav('catalog')}
              className="px-2.5 py-1 rounded bg-zinc-800 border border-zinc-700 text-[11px] font-medium text-zinc-200 shrink-0"
            >
              Browse 584
            </button>
          </div>

          {/* Segmented Touch Tabs [Input] vs [Output] */}
          <div className="flex border-b border-zinc-800 bg-zinc-950 p-1.5 gap-1.5">
            <button
              onClick={() => setActiveTab('input')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded text-center transition-colors ${
                activeTab === 'input' 
                  ? 'bg-zinc-800 text-white shadow-sm' 
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Parameters & Input
            </button>
            <button
              onClick={() => setActiveTab('output')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded text-center transition-colors flex items-center justify-center gap-1.5 ${
                activeTab === 'output' 
                  ? 'bg-zinc-800 text-white shadow-sm' 
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <span>Output</span>
              {executionTime !== null && (
                <span className="text-[10px] font-mono text-emerald-400">
                  ({executionTime}ms)
                </span>
              )}
            </button>
          </div>

          {/* Tab Work Surfaces */}
          <div className="flex-1 overflow-y-auto p-4 pb-24">
            {activeTab === 'input' ? (
              <div className="space-y-3">
                <label className="block text-xs font-medium text-zinc-300">
                  {selectedTool.inputs[0]?.label || 'Input Value'}
                </label>
                <textarea
                  value={inputs.input}
                  onChange={(e) => setInputs({ ...inputs, input: e.target.value })}
                  placeholder={selectedTool.inputs[0]?.placeholder || 'Enter input value...'}
                  rows={10}
                  className="w-full p-3 rounded bg-zinc-950 border border-zinc-800 text-xs font-mono text-white placeholder-zinc-600 focus:outline-none focus:border-[#ff4400]"
                />

                {/* Specific tool toggles */}
                {selectedTool.slug.includes('quick-text-formatter') && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      Target Case
                    </label>
                    <select
                      value={inputs.caseType || 'title'}
                      onChange={(e) => setInputs({ ...inputs, caseType: e.target.value })}
                      aria-label="Target case conversion format"
                      className="w-full p-2.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                    >
                      <option value="title">Title Case</option>
                      <option value="upper">UPPERCASE</option>
                      <option value="lower">lowercase</option>
                      <option value="snake">snake_case</option>
                    </select>
                  </div>
                )}

                <div className="p-3 rounded bg-zinc-900/50 border border-zinc-800/80 text-[11px] text-zinc-400 space-y-1">
                  <div className="flex items-center gap-1.5 text-white font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#ff4400]" />
                    <span>Private In-Browser Sandbox</span>
                  </div>
                  <p>Keystrokes and data are executed strictly in local device RAM.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {output === null ? (
                  <div className="p-12 text-center text-xs text-zinc-500">
                    No output yet. Tap &quot;Execute Tool&quot; below.
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                      <span>Result</span>
                      <button
                        onClick={handleCopy}
                        className="flex items-center gap-1 text-[#ff4400] text-xs font-medium"
                      >
                        {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <pre className="p-3 rounded bg-zinc-950 border border-zinc-800 text-xs font-mono text-zinc-200 overflow-x-auto whitespace-pre-wrap select-text leading-relaxed">
                      {typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sticky Mobile Thumb Action Bar */}
          <div className="fixed bottom-14 left-0 right-0 p-3 bg-[#09090b]/95 backdrop-blur border-t border-zinc-800 flex gap-2 z-30">
            <button
              onClick={() => {
                setInputs({ input: '' });
                setOutput(null);
              }}
              className="px-3.5 py-3 rounded border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
              title="Clear"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={handleExecute}
              disabled={executing}
              className="flex-1 py-3 rounded bg-[#ff4400] active:bg-[#ff5511] text-xs font-bold text-white flex items-center justify-center gap-2 shadow-lg"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>{executing ? 'Processing...' : 'Execute Tool'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 2. CATALOG BROWSER VIEW (All 584 Tools & Categories) */}
      {/* ============================================================ */}
      {bottomNav === 'catalog' && (
        <div className="flex-1 flex flex-col overflow-hidden p-4 pb-20">
          <div className="mb-3 space-y-2">
            <h2 className="text-sm font-bold text-white">Browse 584 Free Tools</h2>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search all tools..."
              className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-600 focus:outline-none"
            />
            <select
              value={selectedCatId}
              onChange={(e) => setSelectedCatId(e.target.value)}
              aria-label="Filter tools by category in mobile catalog"
              className="w-full p-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-300"
            >
              <option value="all">All 28 Categories</option>
              {TOOL_CATEGORIES.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.title} ({cat.toolCount})</option>
              ))}
            </select>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2">
            {catalogResults.map(tool => (
              <div
                key={tool.id}
                onClick={() => {
                  setSelectedTool(tool);
                  setBottomNav('workbench');
                }}
                className="p-3 rounded bg-zinc-900/60 border border-zinc-800/80 active:bg-zinc-800 text-left cursor-pointer"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-xs text-white truncate max-w-[220px]">
                    {tool.title}
                  </span>
                  <span className="text-[10px] font-mono text-zinc-500">{tool.category}</span>
                </div>
                <p className="text-[11px] text-zinc-400 line-clamp-2">
                  {tool.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 3. MOST USED TELEMETRY VIEW */}
      {/* ============================================================ */}
      {bottomNav === 'stats' && (
        <div className="flex-1 flex flex-col overflow-hidden p-4 pb-20">
          <h2 className="text-sm font-bold text-white mb-2">Most Used Features</h2>
          <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
            Your personal usage counter stored in your profile. Zero tool input content is ever saved.
          </p>

          {usageMetrics.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-500 bg-zinc-950 rounded border border-zinc-900">
              You haven&apos;t run any tools yet. Run a calculator, formatter, or converter to see your personal stats here!
            </div>
          ) : (
            <div className="space-y-2">
              {usageMetrics
                .sort((a, b) => b.usageCount - a.usageCount)
                .map((metric, i) => (
                  <div key={metric.toolId} className="p-3 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-medium text-white">{metric.toolId}</div>
                      <div className="text-[10px] font-mono text-zinc-500">
                        Last used: {new Date(metric.lastUsedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-zinc-800 font-mono text-xs text-[#ff4400]">
                      {metric.usageCount} executions
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* 4. ACCOUNT & SETTINGS VIEW */}
      {/* ============================================================ */}
      {bottomNav === 'account' && (
        <div className="flex-1 flex flex-col p-4 pb-20 space-y-4">
          <h2 className="text-sm font-bold text-white">Account & Privacy</h2>
          {user ? (
            <div className="p-4 rounded bg-zinc-900 border border-zinc-800 space-y-3">
              <div className="text-xs text-zinc-400">Signed in as:</div>
              <div className="text-sm font-bold text-white">{user.email}</div>
              <div className="text-[11px] font-mono text-emerald-400">
                &bull; Zero-Retention Session Verified
              </div>
            </div>
          ) : (
            <div className="p-4 rounded bg-zinc-900 border border-zinc-800 space-y-3 text-center">
              <p className="text-xs text-zinc-400">
                Sign in with your email or start a 1-click demo to unlock all 584 tools.
              </p>
              <button
                onClick={onOpenAuthModal}
                className="w-full py-2.5 rounded bg-[#ff4400] text-xs font-bold text-white"
              >
                Sign In / Register
              </button>
            </div>
          )}

          <div className="border-t border-zinc-800 pt-4 space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">Legal Documents</span>
            <a href="/legal/terms" className="block text-xs text-zinc-300 hover:text-white py-1">Terms of Service &rarr;</a>
            <a href="/legal/privacy" className="block text-xs text-zinc-300 hover:text-white py-1">Zero-Retention Privacy Policy &rarr;</a>
            <a href="/legal/data-guarantee" className="block text-xs text-zinc-300 hover:text-white py-1">Plain-Language Data Guarantee &rarr;</a>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* BOTTOM ERGONOMIC MOBILE NAVIGATION BAR */}
      {/* ============================================================ */}
      <nav className="h-14 border-t border-zinc-800 bg-[#0c0c0e] flex items-center justify-around fixed bottom-0 left-0 right-0 z-40 select-none">
        <button
          onClick={() => setBottomNav('workbench')}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-medium ${
            bottomNav === 'workbench' ? 'text-[#ff4400]' : 'text-zinc-500'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>Workbench</span>
        </button>

        <button
          onClick={() => setBottomNav('catalog')}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-medium ${
            bottomNav === 'catalog' ? 'text-[#ff4400]' : 'text-zinc-500'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Catalog (584)</span>
        </button>

        <button
          onClick={() => setBottomNav('stats')}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-medium ${
            bottomNav === 'stats' ? 'text-[#ff4400]' : 'text-zinc-500'
          }`}
        >
          <BarChart2 className="w-4 h-4" />
          <span>Usage</span>
        </button>

        <button
          onClick={() => setBottomNav('account')}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-medium ${
            bottomNav === 'account' ? 'text-[#ff4400]' : 'text-zinc-500'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Account</span>
        </button>
      </nav>
    </div>
  );
}
