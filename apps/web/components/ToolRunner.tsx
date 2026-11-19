'use client';

import React, { useState, useEffect } from 'react';
import { 
  Play, Copy, Trash2, Download, Check, Sparkles, Clock, 
  ShieldCheck, Globe, Zap, RotateCcw, Share2, Star
} from 'lucide-react';
import { ToolItem, ToolErrorDetails } from '@banao/shared-types';
import { executeTool, parseToolError, getSampleInputsForTool } from '@banao/tool-engines';
import { useAuth } from '@/context/AuthContext';
import { AnimatedToolIcon } from './AnimatedToolIcon';
import { ToolErrorState } from './ToolErrorState';
import { InteractiveToolInputs } from './surfaces/InteractiveToolInputs';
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
} from './surfaces/InteractiveToolViewers';

interface ToolRunnerProps {
  tool: ToolItem;
}

export function ToolRunner({ tool }: ToolRunnerProps) {
  const { recordToolUsage } = useAuth();
  const [inputs, setInputs] = useState<Record<string, any>>({
    input: tool.inputs[0]?.defaultValue || ''
  });
  const [output, setOutput] = useState<any>(null);
  const [errorDetails, setErrorDetails] = useState<ToolErrorDetails | null>(null);
  const [executing, setExecuting] = useState(false);
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = (event.target?.result as string) || '';
      setInputs((prev) => ({ ...prev, input: content, fileName: file.name }));
    };
    if (file.type.startsWith('image/')) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file);
    }
  };

  useEffect(() => {
    const defaultSample = getSampleInputsForTool(tool);
    setInputs({
      ...defaultSample,
      input: defaultSample.input !== undefined ? defaultSample.input : (tool.inputs[0]?.defaultValue || '')
    });
    setOutput(null);
    setErrorDetails(null);
    setExecutionTime(null);
  }, [tool]);

  const handleExecute = async () => {
    setExecuting(true);
    setErrorDetails(null);
    try {
      const res = await executeTool(tool, inputs);
      if (res.success) {
        setOutput(res.data);
        setErrorDetails(null);
        setExecutionTime(res.executionTimeMs || 0);
        await recordToolUsage(tool.id, tool.categoryId);
      } else {
        const errDet = res.errorDetails || parseToolError(res.error, tool, inputs);
        setErrorDetails(errDet);
        setOutput({ error: res.error });
      }
    } catch (e: any) {
      const errDet = parseToolError(e, tool, inputs);
      setErrorDetails(errDet);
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
      {/* Top Banner Card with Enterprise Badging */}
      <div className="p-6 rounded-xl bg-white border border-[#E2E5EB] shadow-enterprise space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <AnimatedToolIcon
              categoryId={tool.categoryId}
              category={tool.category}
              size="lg"
              isProcessing={executing}
              isComplete={output !== null && !output?.error}
            />
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#6B7280]">
                  {tool.category}
                </span>
                {tool.isOnline ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                    <Globe className="w-2.5 h-2.5" /> Online Endpoint
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                    <Zap className="w-2.5 h-2.5" /> Client WASM Sandbox
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
                {tool.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>0 Bytes Uploaded</span>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed pt-1">
          {tool.description}
        </p>
      </div>

      {/* Main Interactive Tool Card */}
      <div className="p-6 rounded-xl bg-white border border-[#E2E5EB] shadow-enterprise space-y-6">
        {/* Dynamic Adaptive Input Controls */}
        <InteractiveToolInputs
          tool={tool}
          inputs={inputs}
          setInputs={setInputs}
          onFileDrop={handleFileDrop}
          isDragOver={isDragOver}
          setIsDragOver={setIsDragOver}
        />

        {/* Primary Action Button */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
          <button
            onClick={handleExecute}
            disabled={executing}
            className="w-full sm:w-auto px-6 py-3 rounded-md bg-[#0F62FE] hover:bg-[#0353E9] disabled:opacity-50 text-xs font-bold text-white flex items-center justify-center gap-2 shadow-sm transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>{executing ? 'Processing in Browser RAM...' : 'Calculate / Run Now'}</span>
          </button>

          <span className="text-[11px] font-mono text-[#6B7280]">
            Press Ctrl+Enter to run instantly
          </span>
        </div>

        {/* Output Presentation Box with animated completion badge */}
        {output !== null && (
          <div className="space-y-3 pt-4 border-t border-[#E2E5EB]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
                <span>Output Result</span>
                {executionTime !== null && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>DONE IN {executionTime}ms</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-white border border-[#E2E5EB] hover:border-[#CBD5E1] text-xs font-semibold text-[#111827] transition-colors shadow-enterprise"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? 'Copied to Clipboard' : 'Copy'}</span>
                </button>

                <button
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-white border border-[#E2E5EB] hover:border-[#CBD5E1] text-xs font-semibold text-[#111827] transition-colors shadow-enterprise"
                >
                  <Download className="w-3 h-3" />
                  <span>Download</span>
                </button>
              </div>
            </div>

            {errorDetails ? (
              <ToolErrorState
                error={errorDetails}
                onLoadSample={(sample) => {
                  setInputs(prev => ({ ...prev, ...sample }));
                  setErrorDetails(null);
                  setOutput(null);
                }}
                onReset={() => {
                  setInputs({ input: '' });
                  setErrorDetails(null);
                  setOutput(null);
                }}
                toolName={tool.title}
              />
            ) : typeof output === 'object' && output.error ? (
              <ToolErrorState
                error={parseToolError(output.error, tool, inputs)}
                onLoadSample={(sample) => {
                  setInputs(prev => ({ ...prev, ...sample }));
                  setErrorDetails(null);
                  setOutput(null);
                }}
                onReset={() => {
                  setInputs({ input: '' });
                  setErrorDetails(null);
                  setOutput(null);
                }}
                toolName={tool.title}
              />
            ) : (tool.slug.includes('youtube') || tool.slug.includes('thumbnail')) && output?.thumbnails ? (
              <YouTubeThumbnailViewer data={output} />
            ) : (tool.slug.includes('color') || tool.slug.includes('palette') || tool.slug.includes('hex')) && output?.hex && output?.analogous ? (
              <ColorPaletteViewer data={output} />
            ) : (tool.slug.includes('invoice') || tool.slug.includes('receipt') || tool.slug.includes('pay-stub') || tool.slug.includes('gst')) && output?.items && output?.seller ? (
              <InvoiceViewer data={output} />
            ) : (tool.slug.includes('qr-code') || tool.slug.includes('qr-generator')) && output?.dataUrl ? (
              <QRCodeViewer data={output} />
            ) : (tool.slug.includes('countdown-timer')) && output?.durationSeconds ? (
              <CountdownTimerViewer data={output} />
            ) : (tool.slug.includes('pomodoro') || tool.slug.includes('focus-timer')) && output?.workDurationSeconds ? (
              <PomodoroTimerViewer data={output} />
            ) : (tool.slug.includes('jwt')) && (output?.header || output?.payload) ? (
              <JWTViewer data={output} />
            ) : (tool.slug.includes('contrast')) && output?.ratioString ? (
              <ContrastViewer data={output} />
            ) : (tool.slug.includes('aspect-ratio')) && output?.ratioString && output?.gcd ? (
              <AspectRatioViewer data={output} />
            ) : (tool.slug.includes('email-signature')) && output?.htmlSignature ? (
              <EmailSignatureViewer data={output} />
            ) : (tool.slug.includes('pdf-merger')) && output?.dataUrl ? (
              <PDFMergerViewer data={output} />
            ) : (tool.slug.includes('markdown') || tool.slug.includes('md-to-html')) && output?.html ? (
              <MarkdownViewer data={output} />
            ) : (tool.slug.includes('regex')) && output?.matches ? (
              <RegexViewer data={output} />
            ) : (tool.slug.includes('timestamp') || tool.slug.includes('epoch')) && output?.iso8601 ? (
              <TimestampViewer data={output} />
            ) : (tool.slug.includes('discount') || tool.slug.includes('tip') || tool.slug.includes('bill-split')) && output?.totalBillFormatted ? (
              <DiscountTipViewer data={output} />
            ) : (tool.slug.includes('storage') || tool.slug.includes('byte') || tool.slug.includes('yaml') || output?.yaml || output?.binaryUnits) ? (
              <DataConverterViewer data={output} />
            ) : (
              <pre className="p-4 rounded-lg bg-[#F8F9FA] border border-[#E2E5EB] text-xs font-mono text-[#111827] overflow-x-auto leading-relaxed select-text shadow-inner">
                {typeof output === 'object' ? JSON.stringify(output, null, 2) : String(output)}
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
