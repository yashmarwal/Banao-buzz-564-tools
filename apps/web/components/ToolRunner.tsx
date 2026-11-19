'use client';

import React, { useState, useEffect } from 'react';
import { 
  Play, Copy, Trash2, Download, Check, Sparkles, Clock, 
  ShieldCheck, Globe, Zap, RotateCcw, Share2, Star
} from 'lucide-react';
import { ToolItem } from '@banao/shared-types';
import { executeTool } from '@banao/tool-engines';
import { useAuth } from '@/context/AuthContext';

interface ToolRunnerProps {
  tool: ToolItem;
}

export function ToolRunner({ tool }: ToolRunnerProps) {
  const { recordToolUsage } = useAuth();
  const [inputs, setInputs] = useState<Record<string, any>>({
    input: tool.inputs[0]?.defaultValue || ''
  });
  const [output, setOutput] = useState<any>(null);
  const [executing, setExecuting] = useState(false);
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setInputs({
      input: tool.inputs[0]?.defaultValue || ''
    });
    setOutput(null);
    setExecutionTime(null);
  }, [tool]);

  const handleExecute = async () => {
    setExecuting(true);
    try {
      const res = await executeTool(tool, inputs);
      if (res.success) {
        setOutput(res.data);
        setExecutionTime(res.executionTimeMs || 0);
        await recordToolUsage(tool.id, tool.categoryId);
      } else {
        setOutput({ error: res.error });
      }
    } catch (e: any) {
      setOutput({ error: e.message || 'Execution error' });
    } finally {
      setExecuting(false);
    }
  };

  const handleCopy = () => {
    if (!output) return;
    const textToCopy = typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output);
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReset = () => {
    setInputs({ input: tool.inputs[0]?.defaultValue || '' });
    setOutput(null);
    setExecutionTime(null);
  };

  const handleDownload = () => {
    if (!output) return;
    const content = typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output);
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tool.slug}-result.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Top Banner Card */}
      <div className="p-6 rounded-xl bg-[#0c0c0e] border border-zinc-800 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-zinc-400 bg-zinc-900 px-2.5 py-0.5 rounded border border-zinc-800">
              {tool.category}
            </span>
            {tool.isOnline ? (
              <span className="inline-flex items-center gap-1 text-xs font-mono text-amber-400">
                <Globe className="w-3 h-3" /> Online Endpoint
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-400">
                <Zap className="w-3 h-3" /> In-Browser Sandbox
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
            <ShieldCheck className="w-3.5 h-3.5 text-[#ff4400]" />
            <span>Zero Server Logging</span>
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          {tool.title}
        </h1>
        <p className="text-sm text-zinc-400 leading-relaxed">
          {tool.description}
        </p>
      </div>

      {/* Main Interactive Tool Card */}
      <div className="p-6 rounded-xl bg-[#0c0c0e] border border-zinc-800 space-y-6">
        {/* Input Controls */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-zinc-200">
              {tool.inputs[0]?.label || 'Input Values / Data'}
            </label>
            <div className="flex items-center gap-2">
              <button
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
                title="Reset to default sample"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <textarea
            value={inputs.input}
            onChange={(e) => setInputs({ ...inputs, input: e.target.value })}
            placeholder={tool.inputs[0]?.placeholder || 'Enter input value or text...'}
            rows={8}
            className="w-full p-4 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#ff4400] transition-colors leading-relaxed"
          />

          {/* Conditional Controls for specialized tools */}
          {tool.slug.includes('quick-text-formatter') && (
            <div className="flex items-center gap-3">
              <label className="text-xs text-zinc-400 font-medium">Target Case:</label>
              <select
                value={inputs.caseType || 'title'}
                onChange={(e) => setInputs({ ...inputs, caseType: e.target.value })}
                aria-label="Target case conversion format"
                className="p-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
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

          {tool.slug.includes('base64') && (
            <div className="flex items-center gap-4 text-xs text-zinc-300">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="runner_b64"
                  checked={inputs.mode !== 'decode'}
                  onChange={() => setInputs({ ...inputs, mode: 'encode' })}
                />
                <span>Encode to Base64</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="runner_b64"
                  checked={inputs.mode === 'decode'}
                  onChange={() => setInputs({ ...inputs, mode: 'decode' })}
                />
                <span>Decode Base64</span>
              </label>
            </div>
          )}
        </div>

        {/* Primary Action Button */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          <button
            onClick={handleExecute}
            disabled={executing}
            className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#ff4400] hover:bg-[#ff5511] disabled:opacity-50 text-xs font-bold text-white flex items-center justify-center gap-2 shadow-md transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>{executing ? 'Processing in Browser...' : 'Calculate / Run Now'}</span>
          </button>

          <span className="text-[11px] font-mono text-zinc-500">
            Press Ctrl+Enter to run instantly
          </span>
        </div>

        {/* Output Presentation Box */}
        {output !== null && (
          <div className="space-y-3 pt-4 border-t border-zinc-800 animate-in fade-in duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                <span>Output Result</span>
                {executionTime !== null && (
                  <span className="text-emerald-400 font-mono text-[10px]">
                    &bull; Completed in {executionTime}ms
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded bg-zinc-900 border border-zinc-700 hover:border-zinc-500 text-xs font-medium text-white transition-colors"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? 'Copied to Clipboard' : 'Copy'}</span>
                </button>

                <button
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded bg-zinc-900 border border-zinc-700 hover:border-zinc-500 text-xs font-medium text-white transition-colors"
                >
                  <Download className="w-3 h-3" />
                  <span>Download</span>
                </button>
              </div>
            </div>

            {typeof output === 'object' && output.error ? (
              <div className="p-4 rounded-lg bg-red-950/40 border border-red-800 text-xs text-red-300 font-mono">
                Error: {output.error}
              </div>
            ) : (
              <pre className="p-4 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono text-zinc-200 overflow-x-auto whitespace-pre-wrap leading-relaxed select-text shadow-inner">
                {typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output)}
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
