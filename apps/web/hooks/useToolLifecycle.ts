'use client';

import { useState, useCallback, useEffect } from 'react';
import { ToolItem, ToolLifecycleState, ToolErrorDetails } from '@banao/shared-types';
import { executeTool, parseToolError, getSampleInputsForTool } from '@banao/tool-engines';

export function useToolLifecycle(
  tool: ToolItem,
  onRecordUsage?: (toolId: string, categoryId: string) => Promise<void>
) {
  const [state, setState] = useState<ToolLifecycleState>({ status: 'idle' });
  const [inputs, setInputs] = useState<Record<string, any>>(() => {
    const initial: Record<string, any> = { mode: 'encode' };
    if (tool.inputs && tool.inputs.length > 0) {
      tool.inputs.forEach((inp) => {
        if (inp.defaultValue !== undefined) {
          initial[inp.id] = inp.defaultValue;
        }
      });
      if (initial.input === undefined && tool.inputs[0]) {
        initial.input = tool.inputs[0].defaultValue || '';
      }
    }
    return initial;
  });

  // When selected tool changes, reset state and populate defaults
  useEffect(() => {
    setState({ status: 'idle' });
    const initial: Record<string, any> = { mode: 'encode' };
    if (tool.inputs && tool.inputs.length > 0) {
      tool.inputs.forEach((inp) => {
        if (inp.defaultValue !== undefined) {
          initial[inp.id] = inp.defaultValue;
        }
      });
      if (initial.input === undefined && tool.inputs[0]) {
        initial.input = tool.inputs[0].defaultValue || '';
      }
    }
    setInputs(initial);
  }, [tool.id]);

  const setInputValue = useCallback((key: string, value: any) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }, []);

  const loadSample = useCallback((sample?: Record<string, any>) => {
    const sampleData = sample || getSampleInputsForTool(tool);
    setInputs((prev) => ({ ...prev, ...sampleData }));
  }, [tool]);

  const reset = useCallback(() => {
    setState({ status: 'idle' });
    const initial: Record<string, any> = { mode: 'encode' };
    if (tool.inputs && tool.inputs.length > 0) {
      tool.inputs.forEach((inp) => {
        if (inp.defaultValue !== undefined) {
          initial[inp.id] = inp.defaultValue;
        }
      });
      if (initial.input === undefined && tool.inputs[0]) {
        initial.input = tool.inputs[0].defaultValue || '';
      }
    }
    setInputs(initial);
  }, [tool]);

  const execute = useCallback(async (overrideInputs?: Record<string, any>) => {
    const activeInputs = overrideInputs || inputs;
    const start = performance.now();

    // 1. Validation State
    setState({ status: 'validating', startedAt: start });

    // 2. Execution State
    setState({ status: 'executing', startedAt: start });

    try {
      const res = await executeTool(tool, activeInputs);

      if (res.success) {
        setState({
          status: 'success',
          data: res.data,
          executionTimeMs: res.executionTimeMs || Math.round(performance.now() - start),
          completedAt: Date.now()
        });

        if (onRecordUsage) {
          try {
            await onRecordUsage(tool.id, tool.categoryId);
          } catch {
            // Fail silent for telemetry
          }
        }
      } else {
        const errorDetails: ToolErrorDetails = res.errorDetails || parseToolError(res.error, tool, activeInputs);
        setState({
          status: 'error',
          error: errorDetails,
          attemptedInputs: activeInputs,
          failedAt: Date.now()
        });
      }
    } catch (e: any) {
      const errorDetails: ToolErrorDetails = parseToolError(e, tool, activeInputs);
      setState({
        status: 'error',
        error: errorDetails,
        attemptedInputs: activeInputs,
        failedAt: Date.now()
      });
    }
  }, [tool, inputs, onRecordUsage]);

  return {
    state,
    inputs,
    setInputs,
    setInputValue,
    loadSample,
    reset,
    execute
  };
}
