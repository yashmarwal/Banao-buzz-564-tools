'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { ToolItem, ToolErrorDetails } from '@banao/shared-types';
import {
  executeTool,
  parseToolError,
  getSampleInputsForTool,
  getToolDefinition,
  runToolEngine,
  formatResultViewAsHumanText,
  toolUsesCurrency
} from '@banao/tool-engines';
import { useAuth } from '@/context/AuthContext';
import { CURRENCY_EVENT, getPreferredCurrency } from '@/components/CurrencySelect';
import { initialInputsFor, resolveCopyText, resolveDownload } from '@/lib/tool/session';
import { saveFile } from '@/lib/tool/saveFile';
import { announceTaskDone } from '@/lib/feedback';
import { isAutoRunTool } from '@/lib/tool/autoRun';

/**
 * Everything needed to run one tool: form values, result, errors, run/reset/copy/download.
 * One implementation for every surface (tool page, Studio tab, mobile shell).
 */
export function useToolSession(
  tool: ToolItem,
  { shortcut = true, scrollToResult = true }: { shortcut?: boolean; scrollToResult?: boolean } = {}
) {
  const { recordToolUsage, requireAuth, canRun } = useAuth();
  const slug = tool.slug || tool.id;
  const toolDef = getToolDefinition(slug);
  // The currency picker belongs to money tools only, and only when the tool does
  // not already ask for a currency inside its own form.
  const showCurrencyPicker =
    toolUsesCurrency(slug) && !toolDef?.inputs?.some((field) => field.id === 'currency');
  const resultRef = useRef<HTMLDivElement>(null);
  const executingRef = useRef(false); // blocks a second run while one is in flight (Ctrl+Enter spam)

  const [inputs, setInputs] = useState<Record<string, any>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [output, setOutput] = useState<any>(null);
  const [errorDetails, setErrorDetails] = useState<ToolErrorDetails | null>(null);
  const [executing, setExecuting] = useState(false);
  // What a long job is doing right now ("Shrinking pictures: 12 of 80"), so a big file shows progress and not just a spinner.
  const [progressText, setProgressText] = useState('');
  const [executionTime, setExecutionTime] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const startingInputs = useCallback((): Record<string, any> => {
    const def = getToolDefinition(slug);
    if (def) return initialInputsFor(def, {}, getPreferredCurrency());
    const sample = getSampleInputsForTool(tool);
    return {
      ...sample,
      input: sample.input !== undefined ? sample.input : (tool.inputs?.[0]?.defaultValue || '')
    };
  }, [tool, slug]);

  // New tool: fresh inputs, clear the previous result, remember it as recent.
  useEffect(() => {
    setInputs(startingInputs());
    setFieldErrors({});
    setOutput(null);
    setErrorDetails(null);
    setExecutionTime(null);

    try {
      const recRaw = localStorage.getItem('banao_recents_v1');
      const list: string[] = recRaw ? JSON.parse(recRaw) : [];
      const next = [tool.slug, ...list.filter(s => s !== tool.slug)].slice(0, 12);
      localStorage.setItem('banao_recents_v1', JSON.stringify(next));
      window.dispatchEvent(new Event('banao-recents-changed')); // lets the Studio rail refresh Recent
    } catch { }
  }, [tool, startingInputs]);

  useEffect(() => {
    const onCurrencyChange = (event: Event) => {
      const next = (event as CustomEvent<string>).detail;
      if (next) setInputs((prev) => ({ ...prev, currency: next }));
    };
    window.addEventListener(CURRENCY_EVENT, onCurrencyChange);
    return () => window.removeEventListener(CURRENCY_EVENT, onCurrencyChange);
  }, []);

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

  const handleExecute = useCallback(async () => {
    if (executingRef.current) return;
    if (inputs.__reading) return; // a chosen file is still being read
    if (!requireAuth()) return;
    executingRef.current = true;
    setExecuting(true);
    setErrorDetails(null);
    setFieldErrors({});

    // The tool page scrolls the result into view. A host that manages its own scrolling (the phone panel) opts out.
    const revealResult = () => {
      if (!scrollToResult) return;
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    };

    try {
      const def = getToolDefinition(slug);
      if (def) {
        // File tools never silently run on a generated sample document.
        const needsFile = Array.isArray(def.needs) && def.needs.includes('file');
        const hasUpload = Array.isArray(inputs.__uploadedFiles)
          ? inputs.__uploadedFiles.length > 0
          : Boolean(inputs.file);
        if (needsFile && !hasUpload) {
          setErrorDetails({
            code: 'USER_INPUT_ERROR',
            category: 'missing_input',
            title: 'Add a file to continue',
            message: 'This tool works on your document. Choose or drop a file in the upload box first.',
            suggestion: 'Choose a file in the upload box, then run the tool again.'
          });
          setOutput({ error: 'A file is required before this tool can run.' });
          setExecuting(false);
          return;
        }

        const ctx = {
          onProgress: (progress: number, text?: string) => {
            const pct = Math.round(Math.max(0, Math.min(1, progress > 1 ? progress / 100 : progress)) * 100);
            setProgressText(text ? `${text} (${pct}%)` : `Working… ${pct}%`);
          },
          files: inputs.__uploadedFiles || (inputs.file instanceof Uint8Array ? [{ name: inputs.fileName || 'upload', bytes: inputs.file, data: inputs.file, size: inputs.file.byteLength }] : undefined)
        };
        const res = await runToolEngine(def.slug || def.id, { ...inputs, currency: inputs.currency || getPreferredCurrency() }, ctx);
        if (res.success) {
          setOutput(res.resultView);
          setErrorDetails(null);
          setFieldErrors({});
          setExecutionTime(res.durationMs);
          await recordToolUsage(tool.id, tool.categoryId);
          announceTaskDone(tool.title);
          revealResult();
        } else {
          setErrorDetails({
            code: 'USER_INPUT_ERROR',
            category: 'missing_input',
            title: res.error.title,
            message: res.error.message,
            suggestion: res.error.suggestion
          });
          if (res.error.fieldId) {
            setFieldErrors({ [res.error.fieldId]: res.error.message });
          }
          setOutput(null);
        }
      } else {
        const res = await executeTool(tool, inputs);
        if (res.success) {
          setOutput(res.data);
          setErrorDetails(null);
          setExecutionTime(res.executionTimeMs || 0);
          await recordToolUsage(tool.id, tool.categoryId);
          announceTaskDone(tool.title);
          revealResult();
        } else {
          const errDet = res.errorDetails || parseToolError(res.error, tool, inputs);
          setErrorDetails(errDet);
          setOutput({ error: res.error });
        }
      }
    } catch (e: any) {
      const errDet = parseToolError(e, tool, inputs);
      setErrorDetails(errDet);
      setOutput({ error: e.message || 'Execution error' });
    } finally {
      executingRef.current = false;
      setExecuting(false);
      setProgressText('');
    }
  }, [inputs, tool, slug, scrollToResult, recordToolUsage, requireAuth]);

  // Live answer: tools that are safe to answer as you type (see isAutoRunTool) show their result a moment after the
  // last change, with no Run press. It is quiet: no scrolling, no sound, and a half-typed value shows its hint
  // beside the field instead of an error box. The Run button still works.
  const liveUsageRecorded = useRef(false);
  // Opening a tool and seeing its sample answer is not using it: usage counts once the person changes something.
  const firstSeenInputs = useRef<string | null>(null);
  useEffect(() => { liveUsageRecorded.current = false; firstSeenInputs.current = null; }, [slug]);
  const autoRun = isAutoRunTool(tool, toolDef);
  useEffect(() => {
    if (!autoRun || !canRun || Object.keys(inputs).length === 0 || inputs.__reading) return;
    let stale = false;
    const snapshot = JSON.stringify(inputs);
    if (firstSeenInputs.current === null) firstSeenInputs.current = snapshot;
    const timer = setTimeout(async () => {
      if (executingRef.current) return;
      const res = await runToolEngine(slug, { ...inputs, currency: inputs.currency || getPreferredCurrency() }, {});
      if (stale || executingRef.current) return;
      if (res.success) {
        setOutput(res.resultView);
        setErrorDetails(null);
        setFieldErrors({});
        setExecutionTime(res.durationMs);
        if (!liveUsageRecorded.current && snapshot !== firstSeenInputs.current) {
          liveUsageRecorded.current = true;
          void recordToolUsage(tool.id, tool.categoryId);
        }
      } else {
        setOutput(null);
        setErrorDetails(null);
        setFieldErrors(res.error.fieldId ? { [res.error.fieldId]: res.error.message } : {});
      }
    }, 350);
    return () => { stale = true; clearTimeout(timer); };
    // recordToolUsage and tool are stable for a given tool; the answer follows the inputs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputs, autoRun, canRun, slug]);

  // Keyboard shortcut: Ctrl/Cmd + Enter to run. Pass { shortcut: false } for background tabs
  // so one key press never runs every open tool.
  useEffect(() => {
    if (!shortcut) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleExecute();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleExecute, shortcut]);

  const humanText = () => formatResultViewAsHumanText(output, tool.title);

  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(resolveCopyText(output, humanText));
    } catch {
      return; // clipboard blocked: don't claim success
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReset = () => {
    setInputs(startingInputs());
    setFieldErrors({});
    setOutput(null);
    setErrorDetails(null);
    setExecutionTime(null);
  };

  const handleDownload = () => {
    const file = resolveDownload(output, slug, humanText);
    if (file) saveFile(file);
  };

  // A tool that works on a document cannot do anything until one is chosen: its button says so instead of failing.
  const awaitingFile = Boolean(
    toolDef && Array.isArray(toolDef.needs) && toolDef.needs.includes('file') &&
    !(Array.isArray(inputs.__uploadedFiles) ? inputs.__uploadedFiles.length > 0 : Boolean(inputs.file))
  );

  return {
    toolDef,
    awaitingFile,
    showCurrencyPicker,
    resultRef,
    inputs, setInputs,
    fieldErrors, setFieldErrors,
    output, setOutput,
    errorDetails, setErrorDetails,
    executing,
    progressText,
    executionTime,
    copied,
    isDragOver, setIsDragOver,
    handleFileDrop,
    handleExecute,
    handleCopy,
    handleReset,
    handleDownload
  };
}
