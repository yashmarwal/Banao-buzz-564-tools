'use client';

import React, { useState, useEffect } from 'react';
import { 
  Play, Copy, Trash2, Download, Check, Sparkles, Clock, 
  ShieldCheck, Share2, CornerDownLeft, Globe, Zap, Database
} from 'lucide-react';
import { ToolItem, ToolCategory } from '@banao/shared-types';
import { TOOL_CATEGORIES, getToolsByCategory, searchTools } from '@banao/tool-registry';
import { executeTool } from '@banao/tool-engines';
import { useAuth } from '@/context/AuthContext';

interface DesktopWorkbenchProps {
  initialTool: ToolItem;
}

export function DesktopWorkbench({ initialTool }: DesktopWorkbenchProps) {
  const { recordToolUsage, user } = useAuth();
  const [selectedTool, setSelectedTool] = useState<ToolItem>(initialTool);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [inputs, setInputs] = useState<Record<string, any>>({
    input: initialTool.inputs[0]?.defaultValue || ''
  });
  const [output, setOutput] = useState<any>(null);
  const [executing, setExecuting] = useState(false);
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  // Update input defaults when tool switches
  useEffect(() => {
    setInputs({
      input: selectedTool.inputs[0]?.defaultValue || ''
    });
    setOutput(null);
    setExecutionTime(null);
  }, [selectedTool]);

  // Execute tool
  const handleExecute = async () => {
    setExecuting(true);
    try {
      const res = await executeTool(selectedTool, inputs);
      if (res.success) {
        setOutput(res.data);
        setExecutionTime(res.executionTimeMs || 0);
        // Record ephemeral telemetry
        await recordToolUsage(selectedTool.id, selectedTool.categoryId);
      } else {
        setOutput({ error: res.error });
      }
    } catch (e: any) {
      setOutput({ error: e.message || 'Execution error' });
    } finally {
      setExecuting(false);
    }
  };

  // Keyboard shortcut Ctrl+Enter to run
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleExecute();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedTool, inputs]);

  const handleCopy = () => {
    if (!output) return;
    const textToCopy = typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output);
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClear = () => {
    setInputs({ input: '' });
    setOutput(null);
  };

  const handleDownload = () => {
    if (!output) return;
    const content = typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output);
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedTool.slug}-output.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Filtered tools for the sidebar
  const filteredTools = searchTools(sidebarSearch, selectedCategoryId);

  return (
    <div className="flex-1 flex overflow-hidden bg-[#09090b] text-zinc-100 select-none">
      {/* LEFT PANE: 584 Tools Catalog */}
      <aside className="w-80 border-r border-zinc-800 bg-[#0c0c0e] flex flex-col shrink-0">
        <div className="p-3 border-b border-zinc-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
              Tool Directory
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
              {filteredTools.length} of 584
            </span>
          </div>

          <input
            type="text"
            value={sidebarSearch}
            onChange={(e) => setSidebarSearch(e.target.value)}
            placeholder="Filter list..."
            className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-700"
          />

          <select
            value={selectedCategoryId}
            onChange={(e) => setSelectedCategoryId(e.target.value)}
            aria-label="Filter tools by category"
            className="w-full px-2 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 focus:outline-none cursor-pointer"
          >
            <option value="all">All 28 Domains (584 Tools)</option>
            {TOOL_CATEGORIES.map(cat => (
              <option key={cat.id} value={cat.id}>
                {cat.title} ({cat.toolCount})
              </option>
            ))}
          </select>
        </div>

        {/* Scrollable Tool List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredTools.map(tool => {
            const isSelected = tool.id === selectedTool.id;
            return (
              <div
                key={tool.id}
                onClick={() => setSelectedTool(tool)}
                className={`p-2.5 rounded text-left transition-colors cursor-pointer flex flex-col gap-0.5 ${
                  isSelected 
                    ? 'bg-zinc-800 border border-zinc-700 text-white' 
                    : 'hover:bg-zinc-900/60 border border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-xs truncate max-w-[200px]">
                    {tool.title}
                  </span>
                  {tool.isOnline ? (
                    <span className="text-[9px] font-mono text-amber-400">Online</span>
                  ) : (
                    <span className="text-[9px] font-mono text-emerald-400">Client</span>
                  )}
                </div>
                <span className="text-[10px] text-zinc-500 truncate">
                  {tool.category}
                </span>
              </div>
            );
          })}
        </div>
      </aside>

      {/* CENTER-RIGHT: Active Split Workbench */}
      <main className="flex-1 flex flex-col overflow-hidden bg-[#09090b]">
        {/* Workbench Header */}
        <div className="h-14 border-b border-zinc-800 px-6 flex items-center justify-between bg-[#0c0c0e]">
          <div className="flex items-center gap-3">
            <h1 className="font-bold text-base tracking-tight text-white">
              {selectedTool.title}
            </h1>
            <span className="px-2 py-0.5 rounded bg-zinc-800 text-[10px] font-mono text-zinc-400 uppercase">
              {selectedTool.category}
            </span>
            {selectedTool.isOnline ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-400">
                <Globe className="w-3 h-3" /> Online Endpoint
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400">
                <Zap className="w-3 h-3" /> 100% Client-Side Sandbox
              </span>
            )}
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleClear}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-zinc-800 hover:border-zinc-700 bg-zinc-900 text-xs font-medium text-zinc-400 hover:text-white transition-colors"
              title="Reset Input & Output"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>

            <button
              onClick={handleCopy}
              disabled={!output}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-zinc-800 hover:border-zinc-700 bg-zinc-900 disabled:opacity-40 text-xs font-medium text-zinc-300 hover:text-white transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              onClick={handleDownload}
              disabled={!output}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-zinc-800 hover:border-zinc-700 bg-zinc-900 disabled:opacity-40 text-xs font-medium text-zinc-300 hover:text-white transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>

            <button
              onClick={handleExecute}
              disabled={executing}
              className="flex items-center gap-2 px-4 py-1.5 rounded bg-[#ff4400] hover:bg-[#ff5511] disabled:opacity-50 text-xs font-semibold text-white transition-colors shadow-sm cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>{executing ? 'Processing...' : 'Run Tool'}</span>
              <kbd className="text-[10px] opacity-75 font-mono ml-1">^Enter</kbd>
            </button>
          </div>
        </div>

        {/* Dual Split Panes */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Split: Parameters & Inputs */}
          <div className="w-1/2 border-r border-zinc-800 flex flex-col bg-[#09090b]">
            <div className="px-4 py-2 bg-zinc-950/60 border-b border-zinc-800/80 flex items-center justify-between text-xs font-mono text-zinc-400">
              <span>INPUT / PARAMETERS</span>
              <span className="text-[10px] text-zinc-500">Live Memory Sandbox</span>
            </div>

            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  {selectedTool.inputs[0]?.label || 'Data Input'}
                </label>
                <textarea
                  value={inputs.input}
                  onChange={(e) => setInputs({ ...inputs, input: e.target.value })}
                  placeholder={selectedTool.inputs[0]?.placeholder || 'Enter input value or text...'}
                  rows={16}
                  className="w-full p-3 rounded bg-zinc-950 border border-zinc-800 text-xs font-mono text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#ff4400] transition-colors leading-relaxed resize-none"
                />
              </div>

              {/* Extra Inputs for specialized tools (e.g. case type, mode, options) */}
              {selectedTool.slug.includes('quick-text-formatter') && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Target Case
                  </label>
                  <select
                    value={inputs.caseType || 'title'}
                    onChange={(e) => setInputs({ ...inputs, caseType: e.target.value })}
                    aria-label="Target case conversion format"
                    className="w-full p-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                  >
                    <option value="title">Title Case</option>
                    <option value="upper">UPPERCASE</option>
                    <option value="lower">lowercase</option>
                    <option value="snake">snake_case</option>
                    <option value="camel">camelCase</option>
                    <option value="kebab">kebab-case</option>
                  </select>
                </div>
              )}

              {selectedTool.slug.includes('base64') && (
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="radio"
                      name="b64mode"
                      checked={inputs.mode !== 'decode'}
                      onChange={() => setInputs({ ...inputs, mode: 'encode' })}
                    />
                    <span>Encode to Base64</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="radio"
                      name="b64mode"
                      checked={inputs.mode === 'decode'}
                      onChange={() => setInputs({ ...inputs, mode: 'decode' })}
                    />
                    <span>Decode Base64</span>
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* Right Split: Execution Output */}
          <div className="w-1/2 flex flex-col bg-[#0c0c0e]">
            <div className="px-4 py-2 bg-zinc-950/60 border-b border-zinc-800/80 flex items-center justify-between text-xs font-mono text-zinc-400">
              <div className="flex items-center gap-2">
                <span>OUTPUT / PREVIEW</span>
                {executionTime !== null && (
                  <span className="text-emerald-400 text-[10px]">
                    &bull; {executionTime}ms
                  </span>
                )}
              </div>
              <span className="text-[10px] text-zinc-500">Ephemeral Result</span>
            </div>

            <div className="flex-1 p-4 overflow-y-auto">
              {output === null ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-zinc-600 p-8 space-y-2">
                  <CornerDownLeft className="w-8 h-8 stroke-1 text-zinc-700" />
                  <p className="text-xs">Press &quot;Run Tool&quot; or press Ctrl+Enter to compute output.</p>
                  <p className="text-[11px] text-zinc-600">All transformations execute 100% locally in your browser.</p>
                </div>
              ) : (
                <div className="h-full flex flex-col">
                  {typeof output === 'object' && output.error ? (
                    <div className="p-3 rounded bg-red-950/40 border border-red-800 text-xs text-red-300 font-mono">
                      Error: {output.error}
                    </div>
                  ) : (
                    <pre className="flex-1 p-3 rounded bg-zinc-950 border border-zinc-800 text-xs font-mono text-zinc-200 overflow-auto whitespace-pre-wrap leading-relaxed select-text">
                      {typeof output === 'object' 
                        ? JSON.stringify(output, null, 2) 
                        : String(output)}
                    </pre>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Workbench Bottom Bar */}
        <div className="h-9 border-t border-zinc-800 bg-[#09090b] px-6 flex items-center justify-between text-[11px] font-mono text-zinc-500">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-zinc-400">
              <ShieldCheck className="w-3.5 h-3.5 text-[#ff4400]" />
              <span>Zero-Retention Ephemeral Guarantee: Content never touches server disks</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span>Press ⌘K for Command Launcher</span>
            <span>&bull;</span>
            <span>Banao Buzz 564</span>
          </div>
        </div>
      </main>
    </div>
  );
}
